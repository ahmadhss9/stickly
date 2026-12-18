# Stickly

Stickly is a local-first sticky note app for Windows. The library keeps your notes in one place, and every note can open in its own movable, resizable window.

## Use Stickly

- Press **Ctrl+N** in the library to make a note, or choose a color from the dock. The system-wide shortcut defaults to **Ctrl+Alt+N** and can be changed in Settings.
- Search note text and collection names with **Ctrl+K**. Switch between grid and list views, sort by title or edit time, and use a note’s menu to pin, archive, or move it to Trash.
- Use **Set collection** in the note menu to group notes. Enter a new name to create a collection, or clear the field to remove a note from it.
- Click a note to edit it in a compact window. Pick from 24 palettes, 13 themes, and nine Windows font choices in addition to the theme default. Settings also controls the default font size and whether note windows stay above other apps.
- Press **Ctrl+Enter** to insert or toggle a checklist item. Stickly also keeps Stiq’s inline calculator and screen-edge sticker tabs.
- Click the tray icon to reopen the library. Use the tray menu to quit Stickly. Closing the library leaves open notes available.

## Build on Windows

Install Node.js 24, pnpm, a current stable Rust toolchain, Visual Studio Build Tools with **Desktop development with C++**, and the Microsoft Edge WebView2 Runtime.

```powershell
pnpm install --frozen-lockfile
pnpm tauri dev
```

```powershell
pnpm check
cargo test --locked --manifest-path src-tauri/Cargo.toml
pnpm tauri build
```

The release executable is `src-tauri/target/release/stickly.exe`. The NSIS installer is generated under `src-tauri/target/release/bundle/nsis/`.

## Local data

Stickly stores notes and settings under `%APPDATA%\com.stickly.notes`. To make a manual backup, quit Stickly from the tray and copy that folder. If you have notes from Stiq, quit both apps and copy the JSON files from `%APPDATA%\com.stiq.notes\notes` into Stickly’s `notes` directory. Keep your original folder as a backup.

Stickly builds on the MIT-licensed [Stiq project](https://github.com/yaji33/stiq) by yaji33. See [LICENSE](LICENSE).

