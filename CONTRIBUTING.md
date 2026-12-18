# Contributing to Stiq

Thanks for wanting to help. Stiq is made by one person, so replies can take a few days.

## Report a bug or suggest an idea

[Open an issue](https://github.com/yaji33/stiq/issues/new/choose) and fill in the short form. Please check the [open issues](https://github.com/yaji33/stiq/issues) first in case it's already there.

Found a security problem? Please email it instead. See [SECURITY.md](SECURITY.md).

## Send a change

- **Small fixes:** open a pull request.
- **New features or big changes:** open an issue first. I'd hate for you to spend a weekend on something I can't merge.

Keep each pull request to one change. If it changes how something looks, add a screenshot or a short clip.

## Run Stiq from source

You need Windows 11 and the tools listed in the [README](README.md#development--building-from-source).

```bash
pnpm install
pnpm tauri dev
```

**Already use Stiq?** The version you build shares its notes folder with the installed one. Before you start:

1. Right-click the Stiq tray icon and choose **Quit Stiq**. Only one copy can run at a time.
2. Back up `%APPDATA%\com.stiq.notes`, because your test version opens your real notes.

Before you open a pull request, make sure these pass:

```bash
pnpm check
cd src-tauri
cargo test
```

## What belongs here

This repo is the free version of Stiq. [Stiq Pro](https://stiqnotes.com/pro) is built separately, so its themes, stickers and features don't go in here.

Please keep Stiq offline: no accounts, no tracking, and nothing that sends notes anywhere.

## Making your own version

The code is under the [MIT License](LICENSE), so you're free to change it and share your own app. Please give it its own name, logo and mascot, so people don't mix it up with Stiq.

By sending a change, you agree to share it under the same license.
