---
layout: post
title: "Latest Godot Version: 4.8 Stable, All Releases and Support"
author: godotscribe
categories: [ News and Updates ]
tags: [Godot Versions, Release, Godot 4.8, Godot 4.7, Support]
image: assets/images/articles/godot-versions.png
description: "The latest Godot version is 4.8 (10 December 2026). Support for 4.5 has ended. See every Godot 4 release date and which version your project should use."
featured: false
hidden: false
updated: 2026-12-28
---

**The latest stable Godot version is 4.8**, released on 10 December 2026. Godot 4.7 (latest patch 4.7.2) still has full support, and support for Godot 4.5 has ended. This page lists every Godot 4 release with its date and support status, and we update it with each new release.

Last checked: 28 December 2026.

## 30-second answer

- **New project:** use the latest stable, **Godot 4.8**
- **Existing 4.7 project:** full support. Stay on 4.7.2 or read [what breaks in 4.8](/godot-4-8/) before you move
- **Godot 4.6:** partial support (security and platform issues only). See the [4.6 to 4.7 migration guide](/godot-4-6-to-4-7-migration/)
- **Godot 4.5 and older:** end of life
- **Godot 3:** 3.6 is still supported as the long-term 3.x branch (latest is 3.6.3)
- **Godot 4.9:** in early development (dev 1), not for production

## Current versions and support status

Support status follows the official [release policy](https://docs.godotengine.org/en/stable/about/release_policy.html).

| Branch | Latest release | Date | Support |
|---|---|---|---|
| **4.9** | 4.9 dev 1 | 23 Dec 2026 | Development snapshot, not for production |
| **4.8** | 4.8 | 10 Dec 2026 | Full support (latest stable) |
| **4.7** | 4.7.2 | 18 Aug 2026 | Full support |
| **4.6** | 4.6.3 | 20 May 2026 | Partial support (security and platform issues) |
| **4.5** | 4.5.2 | 19 Mar 2026 | End of life |
| **4.4** | 4.4.1 | 26 Mar 2025 | End of life |
| **4.3** | 4.3 | 15 Aug 2024 | End of life |
| **4.2** | 4.2.2 | 17 Apr 2024 | End of life |
| **4.1** | 4.1.4 | 17 Apr 2024 | End of life |
| **4.0** | 4.0.4 | 3 Aug 2023 | End of life |
| **3.6** | 3.6.3 | 22 Aug 2026 | Long-term support for Godot 3 |

Only the latest patch release of each branch is supported, so update to it before you report a bug.

## Release history

| Version | First stable release |
|---|---|
| 4.0 | 1 March 2023 |
| 4.1 | 6 July 2023 |
| 4.2 | 30 November 2023 |
| 4.3 | 15 August 2024 |
| 4.4 | 3 March 2025 |
| 4.5 | 15 September 2025 |
| 4.6 | 26 January 2026 |
| 4.7 | 18 June 2026 |
| 4.8 | 10 December 2026 |

The release policy page estimates Godot 4.9 for the second or third quarter of 2027.

## What each recent version added

### Godot 4.8

Details: [Godot 4.8 new features and breaking changes](/godot-4-8/).

- **Editor:** the 2D, 3D and Script screens are docks you can float or close, experimental symbol renaming
- **3D:** the `Trail3D` node, texture streaming, screen space contact shadows
- **Android:** an SDK Manager that sets up the Android and Java SDKs
- **C#:** .NET 10 is now the minimum

### Godot 4.7

Details: [Godot 4.7 features](/godot-4-7-features/) and the [4.6 to 4.7 migration guide](/godot-4-6-to-4-7-migration/).

- **Rendering:** HDR output on several platforms, the `AreaLight3D` node, nearest-neighbor filtering for the 3D resolution scale
- **Editor:** the **Asset Store** replaces the Asset Library, inline shader previews, a `MeshLibrary` editor, 2D Scene Paint mode, 3D vertex snapping
- **UI:** a built-in `VirtualJoystick` node, `Control` offset transform properties, searchable `PopupMenu`
- **XR:** day-one production support for Android XR and Steam Frame
- **Scripting:** `Tween.tween_await()`
- **Android:** stable on-device editor build and export tooling (GABE)

### Godot 4.6

- **Jolt Physics** is the default for new 3D projects (existing projects keep their setting). See [Godot Jolt Physics: how to enable Jolt](/godot-jolt-physics-how-to-enable/)
- **Editor:** a modern default theme, bottom panels that act as movable docks, a selection mode without a gizmo
- **Animation:** an IK framework built on `SkeletonModifier3D`
- **Rendering:** a screen space reflections overhaul, glow now blends before tonemapping
- **Windows:** Direct3D 12 is the default for new projects
- **Core:** Unique Node IDs, LibGodot for embedding the engine

### Godot 4.5

- **Accessibility:** experimental screen reader support
- **Rendering:** stencil buffer support, the shader baker, SMAA 1x
- **GDScript:** variadic arguments, abstract classes and methods (`@abstract`), script backtracing
- **Editor:** batch import editing, editor language switching without restart
- **Navigation:** a dedicated 2D navigation server

### Godot 4.4

Experimental Jolt Physics, typed dictionaries, a .NET 8 minimum, the embedded game window and a Metal backend. Details: [Godot 4.4 features and upgrade notes](/godot-4-4-complete-guide/).

## Which version should you use?

| Your situation | Suggested version |
|---|---|
| Starting a new project | Latest stable (4.8) |
| Project on 4.7 | Stay on 4.7.2, or test 4.8 on a copy |
| Project on 4.6 | Plan a move to 4.7 or 4.8. Support is partial |
| Project on 4.5 or older | Plan an upgrade, support has ended |
| Godot 3 project | 3.6 is supported, but consider the cost of a 4.x port before you decide |
| You want to try new features | Test a 4.9 dev snapshot on a copy of your project |

Patch releases are meant to be backward compatible. **Minor releases can include breaking changes**, so test your project before you upgrade and read the official migration guide.

## Upgrade checklist

1. Back up the project or commit everything to Git
2. Read the official migration guide for the target version
3. Open the project in the new version and let it upgrade
4. Test your main scenes, physics, shaders and exports
5. Fix deprecation warnings before you ship

## FAQ

### What is the latest Godot version?
The latest stable release is Godot 4.8 (10 December 2026).

### Is Godot 4.8 out?
Yes. Godot 4.8 stable was released on 10 December 2026. See [what is new and what breaks](/godot-4-8/).

### When is Godot 4.9 coming out?
There is no exact date. The release policy estimates Q2 or Q3 2027. The first dev snapshot came out on 23 December 2026.

### Is Godot 4.5 still supported?
No. According to the release policy, Godot 4.5 and earlier 4.x versions are no longer supported.

### Which Godot versions are supported right now?
Godot 4.8 and 4.7 have full support, Godot 4.6 has partial support, and Godot 3.6 is supported as the long-term Godot 3 branch.

### Should I still use Godot 3?
Godot 3.6 is still supported. For new projects use Godot 4.

## Update log

- **28 December 2026:** Godot 4.8 stable and 4.9 dev 1 added. Support status updated: 4.6 is now partial, 4.5 is end of life.
- **19 November 2026:** Godot 4.8 beta 4 (18 November) added to the table and FAQ.
- **13 November 2026:** Godot 4.8 beta 3 (9 November) added to the table and FAQ.
- **28 October 2026:** first version, checked against the official download archive, release policy and release pages.

## Sources

- [Godot download archive](https://godotengine.org/download/archive/)
- [Release policy (official docs)](https://docs.godotengine.org/en/latest/about/release_policy.html)
- [Godot 4.8 release page](https://godotengine.org/releases/4.8/)
- [Godot 4.7 release page](https://godotengine.org/releases/4.7/)
- [Godot 4.6 release page](https://godotengine.org/releases/4.6/)
- [Godot 4.5 release page](https://godotengine.org/releases/4.5/)
- [Godot 4.4 release page](https://godotengine.org/releases/4.4/)
- [Dev snapshot: Godot 4.9 dev 1](https://godotengine.org/article/dev-snapshot-godot-4-9-dev-1/)
