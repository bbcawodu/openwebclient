<div align="center">

# @openwebclient/ui-ecosystem

**Opt-in streaming ecosystem Web Components with per-vertical subpaths (Live TV, SyncPlay, Music, Books, Admin).**

![Version](https://img.shields.io/badge/version-0.1.10-0ea5e9.svg)
![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)

**Jump to:** &nbsp; [**📦 Install →**](#install) &nbsp;·&nbsp; [**📋 Configuration & Data Contracts →**](#configuration--data-contracts) &nbsp;·&nbsp; [**🏠 Workspace Root →**](../../README.md) &nbsp;·&nbsp; [**🎬 Live Demo →**](../../DEMO.md)

</div>

---

**Problem Solved:** Full-featured media hubs (Jellyfin-class servers and multi-vertical OTT apps) need Live TV EPG guides, DVR timers, SyncPlay watch parties, music hubs, CBZ/EPUB/PDF readers, photo viewers, community threads, and server admin consoles—without forcing basic VOD apps to bundle those verticals. `@openwebclient/ui-ecosystem` ships 14 opt-in `<sbc-*>` Custom Elements with per-vertical subpath imports.

- **Package Directory:** `packages/ui-ecosystem/`
- **Dependencies:** `@openwebclient/backend-contract`, `@openwebclient/media-books`, `@openwebclient/media-core`, `@openwebclient/ui-kit`, `@openwebclient/ui-player`

## Install

```bash
npm install @openwebclient/ui-ecosystem
```

## Subpath Exports

- `@openwebclient/ui-ecosystem/live-tv`
- `@openwebclient/ui-ecosystem/music`
- `@openwebclient/ui-ecosystem/books`
- `@openwebclient/ui-ecosystem/admin`
- `@openwebclient/ui-ecosystem/syncplay`

---

## Configuration & Data Contracts

> **Plain-Language Key Terms:** **EPG / DVR** = Electronic Program Guide (channel/program schedule grid) and Digital Video Recorder scheduling timers · **SyncPlay** = synchronized group watch-party room across multiple clients · **M3U / M3U8** = IPTV playlist format imported into `<sbc-live-tv-guide>`.

### Primary Custom Element Contracts (`<sbc-*>`)

| Tag | Key Properties / Methods | Dispatched CustomEvents | Default / Notes |
| :--- | :--- | :--- | :--- |
| `<sbc-live-tv-guide>` | Props: `channels` (`LiveChannelLike[]`), `programs` (`LiveProgramLike[]`), `timers` (`LiveTimerLike[]`), `supportsDvr` (`boolean`); Methods: `importM3uText()`, `loadM3uUrl()` | `sbc-livetv-action` | Renders EPG channel grid, optional DVR record controls (`supportsDvr`), and IPTV M3U playlist import. |
| `<sbc-live-countdown>` | Props: `eventInfo` (`LiveEventInfo`), `currentTimeMs` (`number \| null`) | `sbc-live-countdown-action`, `sbc-live-ready`, `sbc-live-ended` | Computes `'upcoming' \| 'live' \| 'ended'` status deterministically via `computeLiveEventStatus()`. |
| `<sbc-syncplay-panel>` | Prop: `syncState` (`SyncPlayPanelState`) | `sbc-syncplay-action` | Watch-party room list, member roster, join/leave, and play/pause/seek sync controls. |
| `<sbc-music-hub>` | Prop: `musicState` (`MusicHubState`) | `sbc-music-action` | Album/track browser and playlist launcher backed by `@openwebclient/media-core` `createAudioQueue()`. |
| `<sbc-audio-mini-player>` | Prop: `queueState` | `sbc-audio-action` | Persistent bottom mini-player for background audio playback, shuffle, and repeat. |
| `<sbc-book-reader>` | Prop: `bookState` (`BookReaderState`); Method: `loadArchive(input, options)` | `sbc-reader-loaded`, `sbc-reader-progress`, `sbc-reader-close` | Decodes binary `.cbz`, `.epub`, and `.pdf` archives via `@openwebclient/media-books`; supports keyboard stage commands (`resolveStageKeyCommand`, `computeReaderStep`). |
| `<sbc-photo-viewer>` | Prop: `photos` (`PhotoItem[]`) | `sbc-photo-action` | Full-bleed gallery lightbox with next/previous and zoom/slideshow actions. |
| `<sbc-downloads-panel>` | Prop: `downloads` | `sbc-download-action` | Offline download queue, progress indicators, and expiry/delete controls. |
| `<sbc-cast-picker>` | Prop: `castState` (`CastPickerState`) | `sbc-cast-action` | Remote session discovery and play/pause/cast command launcher. |
| `<sbc-community-panel>` | Props: `itemId` (`string`), `comments` (`CommunityComment[]`) | `sbc-community-action` | Episode/title discussion feed with post/reply/spoiler controls. |
| `<sbc-subtitle-previewer>` | Prop: `subtitleStyle` | `sbc-subtitle-style-change` | Live preview of caption font size, edge style, and background opacity. |
| `<sbc-admin-dashboard>` | Prop: `serverInfo` | `sbc-admin-action` | Compact server health overview and library refresh triggers. |
| `<sbc-server-admin-console>` | Prop: `adminState` (`ServerAdminConsoleState`) | `sbc-admin-console-action` | Multi-tab server administration console (`AdminConsoleTab`: users, API keys, scheduled tasks, logs). |
| `<sbc-setup-wizard>` | — | `sbc-wizard-complete` | First-run Jellyfin/server setup wizard (locale, initial admin user, metadata defaults). |

### Exported Pure Helper Contracts

| Function | Signature / Inputs | Behavior & Defaults |
| :--- | :--- | :--- |
| `computeLiveEventStatus` | `(eventInfo: LiveEventInfo, currentTimeMs?: number)` | Deterministically evaluates countdown remaining ms and live/ended transition states (`currentTimeMs` defaults to `Date.now()`). |
| `computeReaderStep` | `(currentPage, totalPages, delta, spreadMode)` | Clamps single-page or 2-page spread navigation strictly within `[0, totalPages - 1]`. |
| `resolveStageKeyCommand` | `(key, rtl?)` | Maps ArrowLeft/ArrowRight/Home/End/Escape into `ReaderStageCommand`, flipping horizontal direction cleanly in RTL manga mode. |

### Resolution Precedence & Failure Modes

- **Book Reader Memory Reclamation (`<sbc-book-reader>`):** Calling `loadArchive()` automatically invokes `revoke()` on any previously decoded `DecodedBookResult` before loading the new archive, and `disconnectedCallback()` revokes active CBZ `ObjectURL`s on DOM teardown so zero `Blob` URLs leak.
- **ZIP-Slip & Invalid Archive Protection:** `loadArchive()` delegates directly to `@openwebclient/media-books` `decodeBookArchive()`, rejecting `../` ZIP-slip paths, malformed ZIP/EPUB/PDF headers, and unavailable `DecompressionStream` runtimes.
- **Null-Safe State Hydration:** All state setters (`channels`, `programs`, `timers`, `photos`, `comments`, `syncState`, `musicState`, `adminState`, `castState`, `bookState`) normalize `null`/`undefined` safely without throwing.

---

## Where to Go Next

You now have the complete configuration and data contract reference for `@openwebclient/ui-ecosystem`.

- **Related Packages:** [← `@openwebclient/ui-catalog`](../ui-catalog/README.md) · [`@openwebclient/media-books` →](../media-books/README.md) · [`@openwebclient/all` →](../all/README.md)
- **Ecosystem Hub:** [Workspace Root `README.md` →](../../README.md) · [Architecture Overview →](../../docs/architecture.md) · [Visual Demo →](../../DEMO.md)
