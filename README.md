# Fluister

**Fluister** is a quiet desktop sanctuary for saving and watching ASMR videos without opening the full YouTube experience. It is built as a local-first Tauri desktop app with a soft, rain-darkened interface, a small SQLite library, and a deliberately simple workflow: collect YouTube links, categorize them, search by mood or trigger, and settle into a distraction-reduced player when it is time to watch.

> Fluister’s design goal is not to replace YouTube. Its goal is to put a calmer room around the videos you already know you want to watch.

The app is currently an early, usable iteration. It supports saved YouTube links, local video references, categories, notes, duplicate checks, search, external opening, deletion, and **Quiet view** inside the player overlay.

## Table of contents

- [What Fluister does](#what-fluister-does)
- [Current feature set](#current-feature-set)
- [Install and run](#install-and-run)
- [How to use Fluister](#how-to-use-fluister)
- [Useful tips](#useful-tips)
- [Where your library is stored](#where-your-library-is-stored)
- [Development workflow](#development-workflow)
- [Project structure](#project-structure)
- [Troubleshooting](#troubleshooting)
- [Roadmap ideas](#roadmap-ideas)
- [References](#references)

## What Fluister does

Fluister gives you a small, intentional library for ASMR videos. Instead of maintaining a playlist inside a high-stimulation website, you paste individual YouTube links into a local collection, add a title, pick a category, and optionally write notes about why the video works for you. When you play a saved item, Fluister opens it in an embedded player with a surrounding interface designed to stay visually quiet.

The app is built with **Tauri 2**, which pairs a web frontend with a Rust backend for desktop packaging and native integration.[^1] Fluister uses plain HTML, CSS, and JavaScript for the interface, while Rust handles local persistence through SQLite via `rusqlite`.[^2]

| Area | What Fluister provides today |
|---|---|
| Collection | Save YouTube links with title, category, notes, and added date. |
| Watching | Play YouTube links in an embedded modal player with autoplay enabled. |
| Quiet mode | Use **Quiet view** to hide extra detail around the active video. |
| Organization | Filter by categories such as whispering, tapping, scratching, nature, roleplay, sounds, and other. |
| Search | Search saved titles, categories, notes, and YouTube URLs without changing the saved library. |
| Local files | Add a local video reference and play it through the native browser video element. |
| Safety net | Detect duplicate YouTube video IDs and ask before saving the same item again. |

## Current feature set

Fluister’s first priority is a calm add-and-watch loop. The UI therefore favors a small number of visible actions, large cards, soft motion, and a dark mist palette. The main window contains a header, category filters, a library search field, the saved-video count, and a responsive card grid.

| Feature | How it behaves |
|---|---|
| Add YouTube video | Click the **plus** button, paste a YouTube URL, provide a title, select a category, and save. Standard watch URLs, shortened `youtu.be` URLs, embed URLs, and Shorts URLs are recognized when they contain an 11-character YouTube video ID. |
| Import local video | Click the **upload** button, choose or drag a local video, provide metadata, and save the local file path. Supported picker extensions are `mp4`, `mkv`, `webm`, and `mov`. |
| Category filtering | Click a category pill to filter the library. The **All** pill restores the full library. |
| Search | Type into the search field to narrow the current view by title, category, notes, or URL. |
| Play | Click a card or its play button to open the player overlay. |
| Open externally | Click the external-link button on a YouTube card to open the original URL in your browser. |
| Delete | Click the delete button on a card and confirm the prompt to remove it from the library. |
| Keyboard shortcuts | Press `Escape` to close modals. Press `F` while the player overlay is open to toggle **Quiet view**. |

## Install and run

There are two practical ways to use Fluister right now. If you already have a packaged build, install the app from the generated macOS artifact. If you are working from the repository, run or build it from source.

### Option 1: Install a local macOS build

After a successful production build, the macOS app bundle and DMG are written under `src-tauri/target/release/bundle/`. On Apple Silicon Macs, the current generated installer path is:

```text
src-tauri/target/release/bundle/dmg/Fluister_1.0.0_aarch64.dmg
```

Open the DMG, drag **Fluister.app** into your Applications folder if prompted, and launch it like a normal desktop app. Because this is a personal local build and not yet a signed public release, macOS may treat it as an unidentified app. If that happens, use macOS security settings or Control-click/Open according to your local security preference.

### Option 2: Run from source

To work from source, install Node.js, npm, Rust, and the platform prerequisites expected by Tauri.[^3] On macOS, Apple’s Xcode Command Line Tools are commonly required for native compilation. Rust can be installed through `rustup`, which is the standard installer recommended by the Rust project.[^4]

```bash
git clone git@github.com:alecvdp/fluister.git
cd fluister
npm install
npm run dev
```

The development command first copies the editable frontend files from `src/` into `dist/`, then starts Tauri in development mode. Keep editing files in `src/`; `dist/` is generated output.

### Build a distributable app

Use the production build command when you want a packaged desktop artifact.

```bash
npm run build
```

The configured build targets include macOS `.app` and `.dmg` bundles, Windows installer formats, and Linux package formats through Tauri’s bundler configuration. The exact artifacts generated on a given machine depend on the operating system and available platform toolchain.[^5]

## How to use Fluister

When Fluister opens for the first time, the collection is empty and the app shows the empty sanctuary state. Click the **plus** button in the header to add a YouTube video. Paste the URL, enter or adjust the title, choose the category that best fits the trigger or mood, and save it. Fluister stores the record locally and places the newest item first in the grid.

To watch something, click the card itself or use the card’s play button. The player opens in a modal overlay. The video metadata appears below the player, including the source, category, added date, and notes. If you want fewer visible details, click **Quiet view** or press `F`. Quiet view is meant for the moment when you already chose the video and no longer need the library around it.

Search and categories work together. A category pill changes which saved items are loaded from the database, while the search box narrows the visible cards in the current view. This is useful for notes such as “rain,” “soft spoken,” “no talking,” “wood,” or a creator name you manually placed in the title or note.

Local video import is available from the upload button. The app stores the selected file path rather than copying the entire video into the app’s data directory. That makes imports lightweight, but it also means the original file should stay where it is if you want Fluister to keep playing it later.

## Useful tips

| Tip | Why it helps |
|---|---|
| Use notes for triggers, not prose. | Short notes such as `rain`, `fabric`, `close whisper`, or `no midroll` make search more useful later. |
| Keep category choices broad. | Categories work best as calm shelves, while notes can carry the finer-grained distinctions. |
| Rename auto-filled titles. | Fluister can infer a video ID, but it does not yet fetch YouTube metadata automatically. A human-readable title makes the library easier to scan. |
| Use **Quiet view** after choosing. | The app is most relaxing when the collection UI disappears after the decision has been made. |
| Keep local files in stable folders. | Local imports save paths. Moving or deleting the source file can break playback. |
| Prefer known-good YouTube links. | Embedded playback depends on YouTube allowing that video to be embedded and streamed from the current network context. |

## Where your library is stored

Fluister stores its library in a local SQLite database. SQLite is an embedded SQL database engine that reads and writes ordinary disk files rather than requiring a separate database server.[^6] In this app, the database path is computed from the operating system’s local data directory and then extended with `fluister/fluister.db`.

| Data | Storage behavior |
|---|---|
| YouTube videos | Stored as records containing title, source type, YouTube URL, YouTube video ID, category, notes, and timestamps. |
| Local videos | Stored as records containing title, source type, local file path, category, notes, and timestamps. |
| Video files | Not copied into the database. Local imports remain wherever the original file path points. |
| Thumbnails | YouTube cards request thumbnails from YouTube’s thumbnail endpoint based on the saved video ID. |

On macOS, the base local data directory typically resolves under the user’s Library application-support area. The exact base path is determined by the Rust `dirs` crate at runtime, so the most reliable source of truth is the app’s own `src-tauri/src/db.rs` implementation.

## Development workflow

The repository is intentionally simple. The frontend is not bundled by Vite, Webpack, or another JavaScript build system. Instead, a small Node script copies the source files into Tauri’s frontend distribution directory.

```bash
npm install          # install JavaScript dependencies
npm run dev         # sync frontend files and run the desktop app in development mode
npm run build-front # copy src/index.html, src/styles.css, and src/app.js into dist/
npm run build       # build frontend, package with Tauri, then refresh packaged frontend files
```

For Rust-only validation, work inside `src-tauri` and run Cargo directly.

```bash
cd src-tauri
cargo check
```

The most important contributor habit is to edit `src/`, not `dist/`. The `dist/` directory is ignored by Git because it is generated each time the frontend build script runs.

| File or directory | Purpose |
|---|---|
| `src/index.html` | Active HTML shell for the app UI. |
| `src/styles.css` | Active visual system, responsive layout, modal styling, quiet-view styling, and motion preferences. |
| `src/app.js` | Frontend state, rendering, YouTube parsing, modal behavior, search, duplicate checks, and Tauri command calls. |
| `scripts/build-frontend.js` | Copies the active frontend files from `src/` to `dist/`. |
| `scripts/copy-frontend.js` | Copies refreshed frontend files into the packaged macOS app bundle after a build. |
| `src-tauri/src/main.rs` | Tauri command layer exposed to the frontend. |
| `src-tauri/src/db.rs` | SQLite schema, persistence logic, and data-directory path handling. |
| `src-tauri/tauri.conf.json` | Tauri product metadata, window settings, bundle targets, icons, and plugin configuration. |

## Troubleshooting

| Problem | Likely cause | What to try |
|---|---|---|
| `npm run dev` cannot find Tauri | Dependencies are not installed. | Run `npm install` from the repository root, then try again. |
| Rust commands fail | Rust or platform build tools are missing. | Install Rust through `rustup` and confirm `cargo --version` works.[^4] |
| The app opens but the library is empty | This is a new local database or a different user profile. | Add a first video; Fluister creates its database automatically on launch. |
| A YouTube video will not play inside Fluister | The video, network, or YouTube itself may prevent embedded playback. | Use the external-link button to open the video in your browser. |
| A local video stopped playing | The original file was moved, renamed, or deleted. | Re-import the file from its current location. |
| The app feels too animated | System reduced-motion settings may help, and the stylesheet includes reduced-motion handling. | Enable reduced motion at the operating-system level and relaunch the app. |

## Roadmap ideas

Fluister is already useful as a small local sanctuary, but the next iteration could make collection smoother and more resilient. The highest-value improvements would be automatic YouTube metadata lookup, editing existing records, custom categories, backup/export/import, playlists or bedtime queues, thumbnail caching, and a clearer settings screen for motion and interface density.

| Idea | Value |
|---|---|
| Metadata fetching | Automatically fill titles and possibly channel names from YouTube links. |
| Edit saved items | Correct titles, categories, and notes after saving. |
| Custom categories | Let each user create categories that match their own ASMR vocabulary. |
| Backup and export | Make the local library portable between machines. |
| Bedtime queue | Create a low-friction sequence without returning to the full library. |
| Signed releases | Make installation smoother for non-development builds. |

## References

[^1]: [Tauri — Build smaller, faster, and more secure desktop applications](https://tauri.app/)
[^2]: [rusqlite crate documentation](https://docs.rs/rusqlite/latest/rusqlite/)
[^3]: [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/)
[^4]: [Install Rust with rustup](https://www.rust-lang.org/tools/install)
[^5]: [Tauri bundler documentation](https://v2.tauri.app/distribute/)
[^6]: [SQLite documentation — About SQLite](https://www.sqlite.org/about.html)
