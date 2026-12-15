<div align="center">

# Localization Guide

**`shared-browser-client-components` — Zero-dependency `i18n` engine, 7 built-in dictionaries, pluralization & RTL `ar-SA` layout support**

[![Back to README](https://img.shields.io/badge/Docs-README-0ea5e9.svg)](../README.md)
[![Locales: 7 Built-In](https://img.shields.io/badge/Locales-7%20Built--In%20%2B%20RTL-22c55e.svg)](#built-in-locales)

[<kbd>&nbsp;README&nbsp;</kbd>](../README.md) [<kbd>&nbsp;Architecture&nbsp;</kbd>](./architecture.md) [<kbd>&nbsp;Testing & CI&nbsp;</kbd>](./testing-and-ci.md)

</div>

> [!NOTE]
> `shared-browser-client-components` ships with a zero-dependency internationalization engine (`src/core/i18n.ts`), 7 built-in dictionaries (`src/core/locales.ts`), and dependency-injected component localization (`setComponentTranslator` / `tComponent`).

---

## Built-In Locales

| Locale Code | Language | Text Direction |
| :--- | :--- | :--- |
| `en-US` *(canonical source)* | English (United States) | `ltr` |
| `es-419` | Spanish (Latin America) | `ltr` |
| `fr-FR` | French | `ltr` |
| `de-DE` | German | `ltr` |
| `pt-BR` | Portuguese (Brazil) | `ltr` |
| `ja-JP` | Japanese | `ltr` |
| `ar-SA` | Arabic (Saudi Arabia) | `rtl` |

---

## Usage

```ts
import { createI18n } from 'shared-browser-client-components/core';

const i18n = createI18n({ locale: 'ar-SA', fallbackLocale: 'en-US' });
i18n.getDirection(); // 'rtl'
i18n.t('nav.home');  // localized string with automatic fallback to en-US
```

- **Fallback chain:** Missing keys fall back from regional locale (`es-419`) -> language prefix (`es`) -> `en-US` -> key name.
- **Interpolation & pluralization:** Pass parameter maps (`{ count: 3 }`) for token replacement and singular/plural resolution.
- **RTL support:** Calling `i18n.getDirection()` returns `'rtl'` for right-to-left locales (`ar-*`, `he-*`, `fa-*`, `ur-*`) so consuming apps can set `document.documentElement.dir`.

---

## Adding or Updating Translations

1. Add or update canonical English strings in `en-US` inside `src/core/locales.ts` first.
2. Keep all placeholder tokens (e.g., `{count}`, `{title}`, `{seconds}`) identical across translations.
3. Never concatenate translated fragments when word order differs across languages (especially `ja-JP` and `ar-SA`).
4. Run `npm test` to verify `src/core/__tests__/` i18n and RTL assertions pass.
