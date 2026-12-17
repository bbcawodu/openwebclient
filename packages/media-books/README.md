<div align="center">

# @openwebclient/media-books

**Opt-in zero-dependency binary CBZ/EPUB/PDF archive decoders with ZIP-slip guards.**

![Version](https://img.shields.io/badge/version-0.1.6-0ea5e9.svg)
![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)

**Jump to:** &nbsp; [**📦 Install →**](#install) &nbsp;·&nbsp; [**📋 Configuration & Data Contracts →**](#configuration--data-contracts) &nbsp;·&nbsp; [**🏠 Workspace Root →**](../../README.md) &nbsp;·&nbsp; [**🎬 Live Demo →**](../../DEMO.md)

</div>

---

**Problem Solved:** Reading `.cbz` comics, `.epub` ebooks, and `.pdf` documents in browser and Smart TV apps typically drags in megabytes of third-party parsers or risks directory-traversal (`ZIP-slip`) vulnerabilities and leaked `ObjectURL` image blobs. `@openwebclient/media-books` provides zero-dependency binary decoders with strict ZIP-slip rejection, deterministic `revoke()` cleanup, and optional `epub.js`/`pdf.js` adapter hooks.

- **Package Directory:** `packages/media-books/`
- **Dependencies:** None (zero runtime dependencies)

## Install

```bash
npm install @openwebclient/media-books
```

---

## Configuration & Data Contracts

> **Plain-Language Key Terms:** **ZIP-Slip** = a path-traversal attack where a crafted ZIP entry contains `../` segments to escape a target directory · **EOCD** = End of Central Directory record at the tail of a ZIP archive · **`ObjectURL`** = temporary browser blob URL (`blob:...`) that must be explicitly revoked via `revoke()` to prevent memory leaks.

### `DecodeBookArchiveOptions` (`decodeBookArchive`, `decodeCbzArchive`, `decodeEpubArchive`, `decodePdfDocument`)

| Field | Type | Default | Valid Values / Semantics |
| :--- | :--- | :--- | :--- |
| `format` | `'epub' \| 'pdf' \| 'cbz'` | Auto-detected from magic bytes / ZIP contents | Explicit format override bypassing sniffing in `decodeBookArchive()`. |
| `title` | `string` | Derived (`dc:title` for EPUB, `'Comic Archive'` for CBZ, `'EPUB Book'` / PDF fallback) | Overrides `DecodedBookState.title`. |
| `urlApi` | `BookUrlApiLike` (`{ createObjectURL, revokeObjectURL }`) | Global `URL` (if `createObjectURL` exists) else base64 `data:` URI | Controls CBZ page image URL allocation; all created URLs are revoked on `DecodedBookResult.revoke()`. |
| `epubjsAdapter` | `ExternalBookDecoderAdapter` | `undefined` | Optional DI decoder (`{ decode(bytes, title) }`) replacing built-in `META-INF/container.xml` + OPF spine parser. |
| `pdfjsAdapter` | `ExternalBookDecoderAdapter` | `undefined` | Optional DI decoder replacing built-in `%PDF-` text-block parser. |

### Supported Image Extensions & ZIP Entry Contract

- **CBZ Image Extensions (`decodeCbzArchive`):** `.jpg`, `.jpeg`, `.png`, `.webp`, `.gif`, `.avif` (ignores `__MACOSX/` metadata entries; naturally sorted via `localeCompare(..., { numeric: true, sensitivity: 'base' })`).
- **ZIP Compression Methods (`parseZipArchive`):** Supports method `0` (Stored) and method `8` (Deflate via standard Web `DecompressionStream('deflate-raw')` in browsers and Node 22+).
- **`DecodedBookResult` Lifecycle:** Always invoke `result.revoke()` when closing a book or disconnecting `<sbc-book-reader>` to free allocated CBZ `Blob` URLs.

### Resolution Precedence & Failure Modes

- **Auto-Detection Precedence (`decodeBookArchive`):**
  1. Explicit `options.format` (`'pdf'`, `'epub'`, or `'cbz'`).
  2. `%PDF` magic bytes (`0x25 0x50 0x44 0x46`) → `decodePdfDocument()`.
  3. ZIP archive containing `META-INF/container.xml` → `decodeEpubArchive()`; otherwise → `decodeCbzArchive()`.
- **External Adapter Precedence:** If `epubjsAdapter` (for EPUB) or `pdfjsAdapter` (for PDF) is provided, it runs immediately before built-in binary parsing.
- **Explicit Security & Format Errors:**
  - **ZIP-Slip Guard (`sanitizeZipPath`):** Normalizes backslashes and leading slashes; any path segment equal to `'..'` throws `Error('Unsafe ZIP entry path rejected: <rawName>')`.
  - **Malformed ZIP (`parseZipArchive`):** Throws `Error` if `byteLength < 22`, EOCD signature (`0x06054b50`) is missing within the trailing `65,557` bytes, or a central directory header signature (`0x02014b50`) is invalid.
  - **Missing Inflate Runtime:** Reading a deflated (`method === 8`) entry when `DecompressionStream` is unavailable throws `Error('DecompressionStream is unavailable in this runtime for deflated ZIP entries.')`.
  - **Malformed EPUB / PDF:** Throws `Error` if `META-INF/container.xml`, OPF `full-path`, OPF manifest entry, or `%PDF-` magic header is missing.

---

## Where to Go Next

You now have the complete configuration and data contract reference for `@openwebclient/media-books`.

- **Reader UI Component:** [`@openwebclient/ui-ecosystem` (`<sbc-book-reader>`) →](../ui-ecosystem/README.md)
- **Ecosystem Hub:** [Workspace Root `README.md` →](../../README.md) · [Architecture Overview →](../../docs/architecture.md) · [Visual Demo →](../../DEMO.md)
