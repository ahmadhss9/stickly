<p align="center">
  <img src="src-tauri/icons/icon.png" width="112" alt="Stickly app icon" />
</p>

<h1 align="center">Stickly</h1>

<p align="center">
  Local-first sticky notes for Windows, with a full library and a separate window for every note.
</p>

<p align="center">
  <a href="https://github.com/ahmadhss9/stickly/releases/latest"><strong>Download the latest Windows installer</strong></a>
  · <a href="https://github.com/ahmadhss9">Made by Ahmad Hassan</a>
</p>

![Full-screen Stickly library with sample notes, pinned cards, collections, and the color dock](docs/screenshots/stickly-library.png)

## Use Stickly

- Press **Ctrl+N** in the library to make a note, or choose a color from the dock. The system-wide shortcut defaults to **Ctrl+Alt+N** and can be changed in Settings.
- Search note text and collection names with **Ctrl+K**. Switch between grid and list views, sort by title or edit time, and use a note’s menu to pin, archive, or move it to Trash.
- Use **Set collection** in the note menu to group notes. Enter a new name to create a collection, or clear the field to remove a note from it.
- Open any note in its own movable, resizable window. Choose from 48 palettes, 33 themes, and nine Windows fonts plus the theme default.
- Pick one of 100 cozy stickers or the plain paper tab. Use stickers as note badges with the **Stickers** theme, or drag a note to a screen edge to keep it handy as a sticker tab.
- Press **Ctrl+Enter** to insert or toggle a checklist item. The compact note also includes an inline calculator.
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
