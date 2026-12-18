---
layout: post
title: "Watertight Is Not Ready: A Pre-Import Inspection Checklist for AI-Generated Props in Godot 4"
author: tover-wu
categories: [ Tutorials ]
tags: [Godot 4, 3D, GDScript, glTF, AI]
image: assets/images/articles/inspect-ai-generated-3d-props-godot-4.png
description: "A tested Godot 4.8 inspection routine for AI-generated or repaired 3D props: check scale, pivots, boundary edges, materials and hierarchy before import."
featured: false
hidden: false
updated: 2026-12-19
---

**Check the exported mesh in Godot 4.8 with a small inspector script, compare it against a 1 m reference, and count boundary edges after welding by position before you trust a repaired or AI-generated prop in a scene.** A clean preview and a "watertight" label do not prove that the shape you wanted survived the repair or the export.

*Disclosure: I represent [Quady3D AI](https://quady3d.com/tools/stl-repair), a browser-based AI 3D workspace with a free STL repair and inspection tool. The CC0 example meshes and renders below were made for Quady3D AI. This is a workflow guide, not a product review; there are no affiliate links.*

Tested with **Godot 4.8 stable** (`4.8.stable.official.6b1d9928d`) on macOS in headless mode. The example files are original procedural geometry released under CC0 1.0.

## 30-second answer

| Check | What to look at | What it catches |
|---|---|---|
| 1. Format | Open the file as glTF 2.0 (`.glb` or `.gltf`) | Raw STL files that Godot never imports |
| 2. Bounds and pivot | `local_aabb_pos`, `local_aabb_size`, `global_scale` | Wrong unit scale, off-center origin, unexpected rotation or size |
| 3. Boundary edges | Edge count after welding positions by tolerance | Unclosed holes, accidental open edges, repair that only hid a problem |
| 4. Hierarchy and materials | Every mesh node, material slot and rig node | Missing materials, nested meshes a root-only check would miss |
| 5. Collision and manual work | Generated collision shape, opens and thin details | Blind reliance on a trimesh and missing pivot, LOD or retopology work |

## Why a watertight label is not enough

Start with a concrete case. The original CC0 mesh has a curved opening on one side of a curved shell. Running a repair pass closes the opening. It also pulls the surrounding surface inward, so the silhouette changes.

![Original curved-opening mesh with the opening still open on the right side](/assets/images/articles/inspect-ai-generated-3d-props-godot-4-original.png)

*Original: the curved opening is visible on the right.*

![Repaired curved-opening mesh: the opening is closed, but an inward dent replaces it](/assets/images/articles/inspect-ai-generated-3d-props-godot-4-repaired.png)

*After repair: the opening is closed, but a jagged inward dent replaces it.*

When I measured both files in Godot 4.8, the original had **1,798 triangles and 26 boundary edges**. The repaired version had **44,276 triangles and 0 boundary edges**. The repair did close the boundary. It did not preserve the shape.

| File | Local AABB size (Godot units) | Root scale | Triangles | Welded boundary edges | Non-manifold edges |
|---|---|---|---:|---:|---:|
| `curved-hole.glb` (original) | 24.00 x 24.00 x 24.00 | 1, 1, 1 | 1,798 | 26 | 0 |
| `curved-hole-repaired.glb` | 23.94 x 23.95 x 23.94 | 1, 1, 1 | 44,276 | 0 | 0 |
| `open-bracket.glb` (missing lid) | 2.00 x 1.00 x 2.00 | 1, 1, 1 | 10 | 4 | 0 |

The repaired mesh is smaller on every axis (about 0.06 units across), has about 24.6 times as many triangles, and visibly dents where the opening used to be. A topology check alone would have passed it.

## Check 1: Confirm the format Godot actually imports

Godot 4.8's docs list glTF 2.0 (recommended), `.blend`, DAE, OBJ and FBX as 3D scene formats. **STL is not on that list.** When I put `.stl` copies and `.glb` copies in the same test project and ran `--import`, the `.glb` files got `.import` files. The `.stl` files were ignored.

That matters for AI 3D workflows because some generators and repair tools offer STL as a download. Treat STL as an input to your DCC tool, not as a Godot asset:

1. Import the STL into Blender or the tool that produced it.
2. Fix the geometry there and export **glTF 2.0 binary (`.glb`)**.
3. Inspect the `.glb` in Godot. Do not assume the exporter preserved scale, origin, hierarchy or materials.

For basic download and import choices, see the existing guide to [importing AI 3D models into Godot 4](/ai-3d-models-to-godot/). This article is about the inspection pass after that.

## Check 2: Run a small inspector on the real import

Save this script as `res://tools/inspect_mesh.gd` in a Godot 4.8 project, put the `.glb` in `res://props/`, and run it headless:

```gdscript
extends SceneTree

const WELD_SCALE := 10000.0 # 0.0001 Godot units

func _init() -> void:
	call_deferred("_run")

func _run() -> void:
	await process_frame
	var files := OS.get_cmdline_user_args()
	if files.is_empty():
		print("Usage: godot --headless --path . --script res://tools/inspect_mesh.gd -- res://props/your_prop.glb")
		quit(1)
		return
	for file in files:
		print("=== FILE ", file)
		inspect_file(file)
	quit()

func inspect_file(path: String) -> void:
	var res = load(path)
	if res == null:
		print("ERROR: load failed: ", path)
		return
	var inst: Node = res.instantiate()
	root.add_child(inst)
	walk(inst, 0)
	inst.queue_free()

func walk(node: Node, depth: int) -> void:
	var pad := "  ".repeat(depth)
	if node is MeshInstance3D:
		var mi := node as MeshInstance3D
		if mi.mesh != null:
			var stats := mesh_stats(mi.mesh)
			var aabb := mi.mesh.get_aabb()
			var mats: Array[String] = []
			for s in range(mi.mesh.get_surface_count()):
				var mat := mi.mesh.surface_get_material(s)
				mats.append(str(mat.resource_name) if mat != null else "<none>")
			print(pad, "MeshInstance3D ", mi.name, " path=", mi.get_path())
			print(pad, "  local_aabb_pos=", aabb.position, " local_aabb_size=", aabb.size, " global_scale=", mi.global_transform.basis.get_scale())
			print(pad, "  materials=", mats)
			print(pad, "  triangles=", stats.triangles, " boundary_edges=", stats.boundary, " nonmanifold_edges=", stats.nonmanifold)
	else:
		print(pad, node.get_class(), " ", node.name)
	for child in node.get_children():
		walk(child, depth + 1)

func mesh_stats(mesh: Mesh) -> Dictionary:
	var edge_counts := {}
	var triangles := 0
	for surface in range(mesh.get_surface_count()):
		var arrays: Array = mesh.surface_get_arrays(surface)
		var verts: PackedVector3Array = arrays[Mesh.ARRAY_VERTEX]
		var indices = arrays[Mesh.ARRAY_INDEX]
		var has_indices: bool = indices != null and indices.size() > 0
		var index_count: int = indices.size() if has_indices else verts.size()
		triangles += index_count / 3
		for i in range(0, index_count - 2, 3):
			var ia: int = indices[i] if has_indices else i
			var ib: int = indices[i + 1] if has_indices else i + 1
			var ic: int = indices[i + 2] if has_indices else i + 2
			var keys: Array[Vector3i] = [weld_key(verts[ia]), weld_key(verts[ib]), weld_key(verts[ic])]
			for e in range(3):
				var a: Vector3i = keys[e]
				var b: Vector3i = keys[(e + 1) % 3]
				if a == b:
					continue
				var edge: String = "%s|%s" % [a, b] if a < b else "%s|%s" % [b, a]
				edge_counts[edge] = int(edge_counts.get(edge, 0)) + 1
	var boundary := 0
	var nonmanifold := 0
	for count in edge_counts.values():
		if count == 1:
			boundary += 1
		elif count > 2:
			nonmanifold += 1
	return {"triangles": triangles, "boundary": boundary, "nonmanifold": nonmanifold}

func weld_key(v: Vector3) -> Vector3i:
	return Vector3i(roundi(v.x * WELD_SCALE), roundi(v.y * WELD_SCALE), roundi(v.z * WELD_SCALE))
```

Run:

```bash
godot --headless --path . --import --quit
godot --headless --path . --script res://tools/inspect_mesh.gd -- res://props/curved-hole-repaired.glb
```

A short output looks like this:

```text
=== FILE res://props/curved-hole-repaired.glb
Node3D curved-hole-repaired
  MeshInstance3D curved-hole-repaired_glb path=/root/curved-hole-repaired/curved-hole-repaired_glb
    local_aabb_pos=(-11.97044, -11.9767, -11.97044) local_aabb_size=(23.94088, 23.95339, 23.94088) global_scale=(1.0, 1.0, 1.0)
    materials=["curved-hole-repaired_glb_1"]
    triangles=44276 boundary_edges=0 nonmanifold_edges=0
```

The curved-opening files were converted from STL without an authored material, so Godot gives them a default material name. The arm fixture kept named materials such as `Teal enamel` and `Orange tool`, which is what you want to see on a real asset.

The script walks every child node because imported scenes are not always a single mesh. In `inspection-arm.glb`, a `Pedestal` mesh sits beside an `InspectionArmRig` node containing a `Skeleton3D` and an `ArticulatedArm` mesh, followed by an `AnimationPlayer`. A root-only check would miss half the asset.

## Check 3: Compare scale, pivot and shape against intent

Numbers tell you what changed. They do not tell you whether the change was acceptable.

- **Scale.** At root scale `1, 1, 1`, the curved-opening test mesh measures 24 Godot units across. Only you know whether the source was meant to be 24 mm, 24 cm or 24 m. Drop the prop next to a 1 m reference box in a test scene and compare the printed AABB size with the size you intended.
- **Pivot.** `local_aabb_pos` shows where the mesh sits relative to its node origin. `open-bracket.glb` starts at `y = 0` while the curved-hole mesh starts at `y = -12`, so their origins are not equivalent. Decide whether the origin belongs at the base, center, grip point or attach socket before placing the prop.
- **Boundary edges.** The script welds positions on a 0.0001-unit grid before counting edges, because split vertices at UV or normal seams can make a closed surface look open. Too large a weld distance can hide real gaps, so keep it well below your smallest intended detail. Intentional open surfaces such as cloth or one-sided cards will report boundary edges and that is fine.
- **Shape fidelity.** Counts cannot tell you that an opening became a dent. Compare the original and processed result from more than one angle, check important openings and thin walls, and do not assume that zero boundary edges means the repair preserved the design.

## Check 4: Re-import the final GLB in an empty project

Before the prop enters a real scene, paste the final `.glb` and its textures into a fresh empty Godot 4.8 project, run the import command, and look at the inspector output again. Confirm that the scale, pivot and hierarchy match what you expected, that materials arrive in the right slots with their textures, and that normals and orientation look correct in the editor. The repair may have been made for a different destination, and a file that opens is not the same as a file that survived export.

For a repaired prop, keep the original export beside the repaired one during this check. The curved-opening pair shows why: the repaired file passes a closed-mesh check while changing the geometry you may have wanted to keep.

## Check 5: Generate collision, then check what it covers

In Godot 4.8, calling `create_trimesh_collision()` on the repaired mesh and on `open-bracket.glb` each added a `StaticBody3D` with a `CollisionShape3D` using a `ConcavePolygonShape3D`. That is a fast way to get a static prop colliding, but it keeps the mesh's triangle detail. The repaired sample has 44,276 triangles, and its trimesh collision follows the same inward dent.

For a prop the player can push, throw or walk around, inspect the generated shape and consider a simpler box, convex shape or cleaned collision proxy instead. Static level geometry and dynamic props have different needs; see the official [collision shapes guide](https://docs.godotengine.org/en/4.8/tutorials/physics/collision_shapes_3d.html). Also check the pivot, LOD and topology work that still has to be done by hand. The test pair above keeps the same general silhouette, but the repaired mesh is much denser and still has no gameplay-ready pivot or LOD.

## Checklist before the prop enters your scene

- [ ] Source repaired or generated asset is exported as glTF 2.0 `.glb`, not left as an STL
- [ ] The real `.glb` is imported in Godot 4.8 and inspected with a script that walks all mesh nodes
- [ ] `local_aabb_size`, `local_aabb_pos` and `global_scale` match the intended size, origin and pivot
- [ ] Welded boundary-edge count matches intent, and openings and thin walls were compared visually against the original
- [ ] Materials, textures, normals and orientation survive a re-import in an empty project
- [ ] Collision shape is reviewed and fits the prop and its gameplay role
- [ ] Manual pivot, LOD, retopology or decimation work is scheduled if the prop needs it

## Related

- [Import AI 3D models into Godot 4](/ai-3d-models-to-godot/)
- [Is Godot good for 3D?](/is-godot-good-for-3d/)

## Sources

- [Available 3D formats (Godot 4.8 docs)](https://docs.godotengine.org/en/4.8/tutorials/assets_pipeline/importing_3d_scenes/available_formats.html)
- [Node type customization using name suffixes (Godot 4.8 docs)](https://docs.godotengine.org/en/4.8/tutorials/assets_pipeline/importing_3d_scenes/node_type_customization.html)
- [Collision shapes (Godot 4.8 docs)](https://docs.godotengine.org/en/4.8/tutorials/physics/collision_shapes_3d.html)
- [MeshInstance3D class reference (Godot 4.8 docs)](https://docs.godotengine.org/en/4.8/classes/class_meshinstance3d.html)
