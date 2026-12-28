---
layout: post
title: "Fix Wrong-Way glTF Animations in Godot 4.8"
author: soup-has-knees
categories: [ Tutorials, 3D Modeling ]
tags: [Godot 4, glTF, Animation, 3D Modeling]
image: assets/images/articles/godot-gltf-rotation-import-optimizer.png
description: "A measured glTF rotation import problem, the Godot optimizer workaround, and how to compare real animation keys before and after reimporting."
featured: false
hidden: false
---

A wheel or shaft can start and finish its animation in the right orientation, yet spin the wrong way halfway through. If that happens after importing a GLB into Godot 4.8, try disabling its animation import optimizer. Reimport the asset and check the complete motion, not just the first and last frame.

This article uses an original, minimal shaft animation to show the failure, the cost of disabling optimization, and a smaller alternative that worked in this particular test.

Disclosure: Soup Has Knees develops animated game assets. The reproduction below is an independent mathematical schematic, not a commercial asset.

**Tested environment:** Godot 4.8 stable, official build `6b1d9928d`, on Windows. The author personally reran all eleven cases on December 28, 2026, and confirmed the expected six failures and five successful checks. The initial five-case test also reproduced on Linux in 4.8 stable and 4.9-dev1 (official build `1d0a6fe97`).

## Quick fix

1. Select your animated GLB in Godot's FileSystem and open its Import dock.
2. Click **Advanced...** and select the **AnimationPlayer** in the Scene tab.
3. Disable **Optimizer > Enabled**. Leave unrelated mesh and animation settings as they were.
4. Reimport the asset. Play or scrub the entire affected animation, including any quarter-turn or halfway pose where motion looked wrong.

The [Godot 4.8 advanced import documentation](https://docs.godotengine.org/en/4.8/tutorials/assets_pipeline/importing_3d_scenes/advanced_import_settings.html#optimizer) describes the optimizer and recommends leaving it enabled unless it appears to break an import. Disabling it for the affected player is a useful first diagnostic, not a reason to disable every optimizer in a project.

Changing the import FPS alone did not fix the example below.

## A small animation that demonstrates the problem

[Download the standalone synthetic sample](/assets/images/articles/godot-gltf-rotation-import-optimizer/godot-rotation-import-sample.zip) (118 KiB, MIT). It contains eleven small, independent Godot projects and the measurement scripts. No additional model downloads, add-ons or accounts are needed.

The test shaft has one local rotation track with 97 LINEAR glTF quaternion keys, authored at 24 samples per second over four seconds. It makes two complete turns. One source key at 2.0 seconds has a tiny float32 component: the Z component is negative two to the power of minus 23, with W equal to one. The otherwise identical analytic control uses the unperturbed quaternion.

This small difference is sufficient to trigger the observed mismatch when the default optimizer is enabled. It is not evidence that every small rounding difference will break an animation.

### Run the check

Extract the ZIP and open a terminal in one of the numbered project folders. Use the official Godot 4.8 stable executable (on Windows, the console executable) in place of `godot` if it is not on your PATH.

```bash
godot --headless --editor --import --quit
godot --headless --script res://check.gd
godot --headless --script res://inventory.gd -- "res://Schematic Shaft.glb" res://inventory.json
```

Repeat in each clean project folder to compare configurations. The inventory command produces a new file and intentionally refuses to overwrite an existing report.

The first command creates the actual imported Godot scene. The second instantiates it, plays `Shaft_Spin`, seeks to 513 specified timestamps and compares the shaft's local rotation to the source-derived reference. The timestamps include source keys and intermediate positions. The last command reads the actual AnimationPlayer track count and key count, rather than inferring them from the source file.

The checker treats a difference above 0.1 degrees as a failure. Its nonzero exit status is **expected** in the two default optimizer-on perturbed projects and four lower-positive-error variants. The other five should pass. Exit code 2 indicates a setup or identity problem rather than a useful numerical result.

## Results

The table gives counts from actual imports of the same perturbed GLB, except for the separately hashed analytic control.

![Comparison of 30 FPS imports: default optimizer gives nearly 180 degrees error and 11 keys; angular error zero gives negligible error and 19 keys; optimizer off gives negligible error and 121 keys.](/assets/images/articles/godot-gltf-rotation-import-optimizer.png)

| Import configuration | Rotation keys | Samples above 0.1° | Maximum rotation error |
| --- | ---: | ---: | ---: |
| 30 FPS, optimizer on (default) | 11 | 127 / 513 | 179.999990° |
| 24 FPS, optimizer on | 9 | 127 / 513 | 179.999990° |
| 30 FPS, optimizer off | 121 | 0 / 513 | 0.000024° |
| 24 FPS, optimizer off | 97 | 0 / 513 | 0.000017° |
| Analytic control, default import | 11 | 0 / 513 | 0.000027° |

At 2.5 seconds, the default imported rotation differs by almost 180 degrees. The endpoint can still align with the intended orientation. Counting animation clips, checking the duration or looking only at the endpoints would miss this problem.

The table also shows the trade-off. At 30 FPS, disabling optimization retains 121 rather than 11 rotation keys (11 times as many). At 24 FPS, it retains 97 rather than 9 (about 10.8 times as many). These are measured key counts for a four-second, single-track example, not measured memory usage or frame-time penalties. A large skeletal animation may have very different costs.

## Can a lower angular error setting help?

Keep the optimizer enabled, and look for its **Max Angular Error** setting. Godot 4.8's [importer source](https://github.com/godotengine/godot/blob/4.8-stable/editor/import/3d/resource_importer_scene.cpp) defines the default as 0.01 and allows zero. The six additional projects in the sample hold the source constant and vary that setting at 24 and 30 FPS.

| Max Angular Error | Keys at 30 FPS | Failed samples | Keys at 24 FPS | Failed samples |
| --- | ---: | ---: | ---: | ---: |
| 0.01 (default) | 11 | 127 | 9 | 127 |
| 0.001 | 11 | 127 | 9 | 127 |
| 0.0001 | 11 | 127 | 9 | 127 |
| 0 | 19 | 0 | 33 | 0 |

The 0.001 and 0.0001 tests use explicit import sidecar values, so you do not need to assume the editor's slider exposes that precision. At zero, the maximum error was about 0.000034 degrees at both FPS settings. That is within the test's 0.1-degree tolerance and keeps substantially fewer keys than turning optimization off entirely.

Zero is a useful additional option to test on an affected asset. This result does not prove that zero will repair every other glTF animation, or that the retained key count is optimal. If an asset still fails, try disabling the optimizer and compare the actual imported motion again.

## How the rotation comparison works

Quaternions have two equivalent signs: a quaternion and its negation describe the same orientation. Comparing raw component values directly can therefore report an error even when the orientation is identical.

The sample calculates the relative quaternion between the actual and reference local rotations. It computes the angle as twice the two-argument arctangent of the vector-part length and the absolute scalar part, then converts radians to degrees. This expresses the smallest orientation difference. The check uses the imported node's local transform, not world-space camera movement or an animation track preview.

To investigate another rigid animated object, first establish that the source animation and the imported node are in the same coordinate and rest frame. Bind the source channel to the correct imported node and clip; otherwise the numeric comparison can be misleading. Then inspect the actual motion across the duration and keep one fresh import per setting.

## Related Godot issue

[Godot issue #87813](https://github.com/godotengine/godot/issues/87813) described an earlier rotation optimization problem with a full turn. It was closed after [pull request #87817](https://github.com/godotengine/godot/pull/87817) addressed collinear quaternion rotations larger than 180 degrees for Godot 4.3.

The result here is related in symptom, but uses a distinct original two-turn fixture and a controlled near-identity perturbation on later versions. It does not establish that the same internal cause is responsible. Older releases were not tested with this fixture, so there is no regression claim.

## What this test does and does not prove

It verifies a single local rotation track in controlled, independent imports, with a numerical tolerance and 513 sampled orientations. It does not establish physical accuracy, collision behavior, skeleton deformation, rendered appearance, continuous between-sample behavior or performance on a large animation library.

The practical takeaway is to check actual motion immediately after importing a rotating asset. If changing settings solves the discrepancy, retain the narrowest verified change and document it for the next import.

