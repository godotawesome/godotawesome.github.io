---
layout: post
title: "Godot Export to Windows .exe: Steps and Fixes (Godot 4.8)"
author: godotscribe
categories: [ Tutorials ]
tags: [Godot 4, Export, Windows]
image: assets/images/articles/godot-export-windows-exe.png
description: "Export a Godot 4.8 game to a Windows .exe in 5 steps, ship it as one file with Embed PCK, and fix 7 common errors: templates, icons, missing files and more."
featured: false
hidden: false
---

**To export a Godot game as a Windows .exe, install the export templates (Editor > Manage Export Templates), add a Windows Desktop preset in Project > Export, and click Export Project.** Turn on **Embed PCK** if you want a single file instead of an .exe plus a .pck. Most "my export is broken" problems come from missing templates, file name case, or files Godot does not export by default.

Written for **Godot 4.8 stable** (released 10 December 2026, per the [official download page](https://godotengine.org/download/windows/)). We wrote this from the official Godot 4.8 docs and did not run it for this page.

Last checked: 14 December 2026.

## 30-second answer

| Question | Answer |
|---|---|
| What do I need first? | Export templates for your exact Godot version: **Editor > Manage Export Templates** ([exporting projects](https://docs.godotengine.org/en/4.8/tutorials/export/exporting_projects.html)) |
| Which preset? | **Windows Desktop** |
| What files do I get? | An .exe plus a .pck with your project data ([exporting for Windows](https://docs.godotengine.org/en/4.8/tutorials/export/exporting_for_windows.html)) |
| Can it be one file? | Yes, tick `binary_format/embed_pck` (Embed PCK), up to about 3.89 GB |
| Which CPU architecture? | x86_64 by default. x86_32 and arm64 are also available |
| How do I set the .exe icon? | Preset option **Application > Icon** (ICO, or PNG/WebP/SVG converted for you) ([icon docs](https://docs.godotengine.org/en/4.8/tutorials/export/changing_application_icon_for_windows.html)) |
| Can I export from the command line? | `godot --export-release "Windows Desktop" game.exe` |
| Can I export to Windows from macOS or Linux? | Yes, code signing then uses osslsigncode instead of SignTool |

## Export in 5 steps

1. **Install templates.** Open **Editor > Manage Export Templates...**, download the templates for your version and click install. "Export templates must be installed to export projects" ([docs](https://docs.godotengine.org/en/4.8/tutorials/export/exporting_projects.html)).
2. **Add the preset.** Open **Project > Export...**, click **Add...** and choose **Windows Desktop**.
3. **Set the options you care about** (table below): Embed PCK, icon, product name and version.
4. **Export.** Click **Export Project...**, pick an empty folder outside your project and name the file `something.exe`. "Export Project" makes a playable build; "Export PCK/ZIP" only exports the data, without an executable ([docs](https://docs.godotengine.org/en/4.8/tutorials/export/exporting_projects.html)).
5. **Test on a clean folder.** Copy the output to another folder (or another PC) and run it there. That catches missing files and paths that only worked inside the project.

## Preset options worth knowing

All names come from the [EditorExportPlatformWindows class reference (4.8)](https://docs.godotengine.org/en/4.8/classes/class_editorexportplatformwindows.html).

| Option | What it does |
|---|---|
| `binary_format/embed_pck` | Embeds project resources into the executable, so you ship one file |
| `binary_format/architecture` | `x86_64`, `x86_32` or `arm64` |
| `application/icon` | The .exe icon. Empty falls back to the Windows Native Icon setting, then the project icon |
| `application/modify_resources` | Sets the icon and metadata of the .exe from the other `application/*` values |
| `application/product_name`, `file_version`, `company_name` | Metadata Windows shows in file properties |
| `application/export_d3d12` | Ships the Direct3D 12 runtime libraries. By default they are only exported if your project uses the d3d12 driver |
| `debug/export_console_wrapper` | Exports a second executable that runs the game with console output, useful for reading errors |
| `shader_baker/enabled` | Compiles shaders into the build ahead of time (Forward+ and Mobile only) |
| `codesign/enable`, `codesign/identity` | Signs the .exe with your certificate |

## Set a custom .exe icon

- In the Windows Desktop preset, set **Application > Icon**. Since Godot 4.1 you can give it a PNG, WebP or SVG and Godot creates the ICO for you ([icon docs](https://docs.godotengine.org/en/4.8/tutorials/export/changing_application_icon_for_windows.html)).
- If you make the ICO yourself, it must contain all of these sizes: 16, 32, 48, 64, 128 and 256 pixels. Missing sizes keep the default Godot icon.
- The taskbar icon comes from **Project Settings > Application > Config > Windows Native Icon** (enable Advanced Settings to see it).
- Icon did not change? Windows caches icons. The docs suggest running:

```powershell
ie4uinit.exe -ClearIconCache
```

Older tutorials say you must install **rcedit** for icons. The Godot 4.8 Windows export docs do not mention rcedit. In 4.8 the `application/modify_resources` option is what writes the icon and metadata.

## Export from the command line

```powershell
godot --path C:\path\to\project --export-release "Windows Desktop" builds/game.exe
```

- The name in quotes must match your preset name.
- The output path is "relative to the project path or absolute", not relative to the folder you ran the command from ([exporting projects](https://docs.godotengine.org/en/4.8/tutorials/export/exporting_projects.html)).
- Use `--export-debug` for a debug build and `--export-pack` to export only the .pck.
- Presets live in `export_presets.cfg`, which you can commit. Passwords and keys go to `.godot/export_credentials.cfg`, which you should not commit.

## Code signing (optional)

Godot can sign the .exe on export ([exporting for Windows](https://docs.godotengine.org/en/4.8/tutorials/export/exporting_for_windows.html)):

1. Install the Windows SDK (for `SignTool.exe`) on Windows, or `osslsigncode` on macOS and Linux. You also need a code signing certificate.
2. In **Editor Settings > Export > Windows**, point **Sign Tool** at that program.
3. In the Windows Desktop preset, set code signing **Enabled** to true and **Identity** to your certificate.
4. On CI, override the values with `GODOT_WINDOWS_CODESIGN_IDENTITY_TYPE`, `GODOT_WINDOWS_CODESIGN_IDENTITY` and `GODOT_WINDOWS_CODESIGN_PASSWORD`.

## Common problems

| Problem | Cause | Fix |
|---|---|---|
| "No export template found" or the Export button is disabled | Templates missing or for another version | **Editor > Manage Export Templates**, install for your exact version ([docs](https://docs.godotengine.org/en/4.8/tutorials/export/exporting_projects.html)) |
| Works in the editor, "file not found" in the .exe | File name case differs from the path in code. "Godot's PCK virtual filesystem is case-sensitive" even on Windows | Use lowercase `snake_case` names for every file and folder ([project organization](https://docs.godotengine.org/en/4.8/tutorials/best_practices/project_organization.html)) |
| `.json`, `.txt` or `.csv` files missing after export | They are not resources, so they are not exported by default | Add them in the preset's **Resources** tab filter, for example `*.json` ([docs](https://docs.godotengine.org/en/4.8/tutorials/export/exporting_projects.html)) |
| A folder like `.data/` is missing | Files and folders starting with a period are never exported | Rename the folder |
| Saving fails in the exported game | Writing to `res://`, which is likely read-only at runtime | Save to `user://`. On Windows that is `%APPDATA%\Godot\app_userdata\[project_name]` by default ([data paths](https://docs.godotengine.org/en/4.8/tutorials/io/data_paths.html)) |
| .exe still shows the Godot icon | ICO missing a size, or Windows icon cache | Include all six sizes, then clear the icon cache ([icon docs](https://docs.godotengine.org/en/4.8/tutorials/export/changing_application_icon_for_windows.html)) |
| Embed PCK export fails on a big game | Embedding only works up to about 3.89 GB (exe plus PCK) | Ship the .pck next to the .exe ([exporting for Windows](https://docs.godotengine.org/en/4.8/tutorials/export/exporting_for_windows.html)) |
| You want to see errors from the .exe | Release builds have no console | Export with `debug/export_console_wrapper` and run the console executable |
| Windows or antivirus warns about the .exe | Not covered in the official docs | Godot's documented tool is code signing (section above) |

## Checklist before you share the .exe

- [ ] Export templates match your editor version (4.8)
- [ ] All file and folder names are lowercase `snake_case`
- [ ] Non-resource files (`.json`, `.txt`, `.csv`) added to the Resources filter
- [ ] Save files go to `user://`, never `res://`
- [ ] Icon set (ICO with all six sizes, or PNG/WebP/SVG)
- [ ] Product name and version filled in
- [ ] Embed PCK on for a single file (under ~3.89 GB)
- [ ] Tested from a folder outside the project

## Related guides

- Shipping to the browser instead? [Godot web export (HTML5)](/godot-web-export-html5-quick-guide/)
- Fix window size and scaling in the exported game: [Godot get viewport, window and screen size](/godot-get-window-screen-size/)
- Which version should you export with? [Godot versions](/godot-versions/)

## Sources

- [Godot download page (4.8 stable, 10 December 2026)](https://godotengine.org/download/windows/)
- [Exporting for Windows (4.8)](https://docs.godotengine.org/en/4.8/tutorials/export/exporting_for_windows.html)
- [Exporting projects (4.8)](https://docs.godotengine.org/en/4.8/tutorials/export/exporting_projects.html)
- [EditorExportPlatformWindows class reference (4.8)](https://docs.godotengine.org/en/4.8/classes/class_editorexportplatformwindows.html)
- [Changing application icon for Windows (4.8)](https://docs.godotengine.org/en/4.8/tutorials/export/changing_application_icon_for_windows.html)
- [Project organization: case sensitivity (4.8)](https://docs.godotengine.org/en/4.8/tutorials/best_practices/project_organization.html)
- [File paths in Godot projects (4.8)](https://docs.godotengine.org/en/4.8/tutorials/io/data_paths.html)
