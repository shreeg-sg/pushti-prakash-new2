# PushtiPrakash / White-Label Reader — Complete JSON Configuration Guide

Quick personal reference for all **16 configurable JSON files** across the app and media repositories.

## Common Conventions

- **`LocalizedMap`**: `{ "hi": "...", "gu": "...", "en": "..." }` — fallback order in code: `activeLang` → `hi` → `gu` → `en` → first available value.
- **Safe ID**: Letters, numbers, `_`, and `-` only (`^[a-zA-Z0-9_-]+$`).
- **Date format**: `"YYYY-MM-DD"` (e.g., `"2026-12-01"`).
- **Media paths**: Relative to `src/assets/` (e.g., `"images/logo.png"`) or a full `https://` URL.
- **Safe HTML**: Allowed tags are `<b>`, `<strong>`, `<i>`, `<em>`, `<u>`, `<br>`, `<span>`, `<p>`, `<ul>`, `<ol>`, `<li>`, `<a>`. Scripts, iframes, and event handlers are stripped automatically by `SecurityUtil`.

---

## 1. `app_identity.json`
- **Path**: `src/assets/mock/app_identity.json`
- **Status**: **Mandatory** (remote sync fails if missing or invalid).

| Attribute | Type | Required | Conditions / Rules |
| :--- | :--- | :--- | :--- |
| `defaultAppName` | `string` | Yes | Fallback app name and HTML `<title>`. |
| `appName` | `LocalizedMap` | Yes | Displayed in header, sidebar, splash overlay, and About page. |
| `mediaBaseUrl` | `string` (URL) | No | Base CDN URL for images, audio, and chapters; falls back to `environment.defaultMediaBaseUrl`. |
| `logoUrl` | `string` (path) | Yes | e.g., `"images/logo.png"`. Falls back to bundled `assets/images/logo.png` on error. |
| `watermarkUrl` | `string` (path) | No | Background watermark image; falls back to `logoUrl` if omitted. |
| `developerCredit` | `string` | No | Sidebar footer text (e.g., `"© 2026 by ShreeG"`). |
| `footerCredit` | `string` | No | Alias for `developerCredit` when `developerCredit` is omitted. |
| `enableTts` | `boolean` | No | Shorthand alias for `features.enableTts` (default `true`). |
| `features.enableTts` | `boolean` | No | Default `true`. `false` hides TTS fallback and TTS badges. |
| `features.enableAudio` | `boolean` | No | Default `true`. `false` hides recorded MP3 playback. |
| `features.enableCalendar` | `boolean` | No | Default `true`. `false` hides Tippani / Calendar in the sidebar. |
| `theme.primary` | `string` (hex) | Yes | Toolbar, buttons, headings (`#RGB`, `#RRGGBB`, or `#RRGGBBAA`; default `#8B2635`). |
| `theme.secondary` | `string` (hex) | Yes | Accents, highlights, badges (default `#D4AF37`). |
| `theme.tertiary` | `string` (hex) | Yes | TTS badge color (default `#2E5A44`). |
| `theme.background` | `string` (hex) | Yes | Page background (default `#FFFDF9`). |
| `theme.surface` | `string` (hex) | No | Cards and list items (default `#FFF8EC`). |
| `theme.textPrimary` | `string` (hex) | No | Primary body text color (default `#2C1810`). |
| `theme.textSecondary` | `string` (hex) | No | Muted / subtitle text color (default `#6E4F42`). |

---

## 2. `auth_config.json`
- **Path**: `src/assets/mock/auth_config.json`
- **Status**: **Optional** (if omitted or `enabled: false`, login screen is skipped).

| Attribute | Type | Required | Conditions / Rules |
| :--- | :--- | :--- | :--- |
| `enabled` | `boolean` | Yes | `true` enables login when `supabaseUrl` and `supabaseAnonKey` are valid. |
| `tenantId` | `string` | No | Matches Supabase `tenant_id` and `uniqueId.json` folder; falls back to `environment.clientKey`. |
| `supabaseUrl` | `string` (URL) | Yes* | *Required when `enabled: true`. Must not contain `"YOUR_PROJECT_REF"`. |
| `supabaseAnonKey` | `string` | Yes* | *Required when `enabled: true` (Supabase publishable/anon key). |
| `inactivityExpiryDays` | `number` | No | Default `30` (minimum `1`). Enforced both locally and on server. |
| `requireUniqueId` | `boolean` | No | Default `false`. `false` (Temple/Open mode) shows Name, Email, Mobile, State. `true` (College/Org mode) shows **only** Unique ID + Email (`name`/`mobile`/`state` stored as `NULL`). |
| `uniqueIdSource` | `"supabase"` \| `"json"` | No | Used only when `requireUniqueId: true`. Default `"supabase"` (`allowed_unique_ids` table); `"json"` checks `uniqueIdJsonPath`. |
| `uniqueIdJsonPath` | `string` (path) | No | Used when `uniqueIdSource: "json"`. Default `"mock/<tenantId>/uniqueId.json"`. |
| `uniqueIdLabel` | `LocalizedMap` | No | Custom label for Unique ID input (e.g., `"Roll Number"`). |
| `fields.name.required` | `boolean` | No | Open mode only. Default `true` (always mandatory in DB). |
| `fields.email.required` | `boolean` | No | Open mode only. Default `true` (always mandatory in DB). |
| `fields.mobile.required` | `boolean` | No | Open mode only. Default `false`. If entered, must be 6–15 digits. |
| `fields.state.required` | `boolean` | No | Open mode only. Default `false`. Indian States/UTs dropdown. |

---

## 3. `uniqueId.json`
- **Path**: `src/assets/mock/<tenantId>/uniqueId.json`
- **Status**: **Optional** (used only when `requireUniqueId: true` and `uniqueIdSource: "json"`).
- **Root**: Array of entries, or object with `ids` / `uniqueIds` array.

| Attribute | Type | Required | Conditions / Rules |
| :--- | :--- | :--- | :--- |
| `tenant` | `string` | No | Informational tenant name. |
| `description` | `string` | No | Informational description. |
| `ids` (or `uniqueIds`) | `array` | Yes | Allowlist array of objects. |
| `ids[].id` | `string` | Yes | Aliases: `uniqueId`, `rollNo`. Matched case-insensitively. |
| `ids[].email` | `string` | Yes | Must match the user's email (strict ID + Email pairing). |
| `ids[].active` | `boolean` | No | Alias: `isActive`. `false` blocks login. |

---

## 4. `supportedLanguages.json`
- **Path**: `src/assets/mock/supportedLanguages.json`
- **Root**: Array of language objects.

| Attribute | Type | Required | Conditions / Rules |
| :--- | :--- | :--- | :--- |
| `code` | `string` | Yes | Language key used across all JSONs (`"hi"`, `"gu"`, `"en"`, `"mr"`). |
| `name` | `string` | Yes | Native display label (e.g., `"हिन्दी"`, `"ગુજરાતી"`). |
| `ttsLocale` | `string` | Yes | BCP-47 TTS voice locale (e.g., `"hi-IN"`, `"gu-IN"`, `"en-IN"`). |
| `isEnabled` | `boolean` | Yes | `false` hides the language. If the user's active language is disabled, the app auto-switches to the first enabled language. |

---

## 5. `ui_translations.json`
- **Path**: `src/assets/mock/ui_translations.json`
- **Root**: Object mapping UI key → `LocalizedMap` (72 keys).

| Attribute | Type | Required | Conditions / Rules |
| :--- | :--- | :--- | :--- |
| `<ui_key>` | `LocalizedMap` | Yes | Provide `hi`, `gu`, and `en` strings. If a key is missing, the UI falls back to its built-in English default. Covers onboarding, sidebar, dashboard, search, offline/retry, chapters, reader, TTS, bookmarks, settings, about, tippani, and login. |

---

## 6. `books.json`
- **Path**: `src/assets/mock/books.json`
- **Status**: **Mandatory** (must contain at least 1 book).
- **Root**: Array of `Book` catalog objects.

| Attribute | Type | Required | Conditions / Rules |
| :--- | :--- | :--- | :--- |
| `id` | `string` | Yes | Safe ID (e.g., `"book_84_varta"`). |
| `order` | `number` | Yes | Ascending display order on Dashboard. |
| `isVisible` | `boolean` | Yes | `false` hides the book from Dashboard, Sidebar, and routes. |
| `coverImageUrl` | `string` (path) | Yes | e.g., `"images/84_varta.jpg"` (used as card watermark). |
| `title` | `LocalizedMap` | Yes | Book title on card, header, and sidebar. |
| `subtitle` | `LocalizedMap` | No | Short description under the book title. |
| `chapterCount` | `number` | No | Shown on Dashboard badge before chapters load; falls back to `chapters.length`. |
| `chaptersUrl` | `string` (path) | No | Split chapter list path (e.g., `"mock/books/book_84_varta.json"`). Defaults to `"mock/books/<bookId>.json"`. |
| `chapters` | `Chapter[]` | Yes | Set to `[]` for split-book lazy loading (cached offline on device). |

---

## 7. Split Book Chapter List (`books/<bookId>.json`)
- **Path**: `src/assets/mock/books/<bookId>.json`
- **Root**: Array of `Chapter` objects (or `{ "chapters": [...] }`).

| Attribute | Type | Required | Conditions / Rules |
| :--- | :--- | :--- | :--- |
| `id` | `string` | Yes | Safe ID (e.g., `"ch_varta84_1"`). |
| `order` | `number` | Yes | Ascending sort order and circle index badge. |
| `isVisible` | `boolean` | Yes | `false` hides chapter from list and reader. |
| `title` | `LocalizedMap` | Yes | Chapter title in list, sidebar, and reader. |
| `subtitle` | `LocalizedMap` | No | Optional sub-heading under chapter title. |
| `audioUrl` | `LocalizedMap` | No | e.g., `{ "hi": "audio/file.mp3" }`. If set and `enableAudio: true`, tries MP3 first and auto-falls back to TTS on 404/error. |
| `durationSeconds` | `number` | No | Optional audio duration metadata. |
| `contentUrl` | `string` (path) | No | Transcript JSON path (e.g., `"chapters/<bookId>/<chapterId>.json"`). Auto-prefixes `"mock/"` if omitted. |
| `images` | `string[]` | No | Optional chapter header image paths. |
| `transcript` | `LocalizedMap` | No | Optional inline transcript (rarely used when `contentUrl` is set). |

---

## 8. Chapter Content (`chapters/<bookId>/<chapterId>.json`)
- **Path**: `src/assets/mock/chapters/<bookId>/<chapterId>.json`
- **Behavior**: Loaded on demand in `ReaderPage` and cached offline in `Preferences`.

| Attribute | Type | Required | Conditions / Rules |
| :--- | :--- | :--- | :--- |
| `id` | `string` | Yes | Must match `chapter.id`. |
| `bookId` | `string` | No | Informational parent book ID. |
| `images` | `string[]` | No | Solid, centered header illustrations above text. Alias: `image` (single string). Broken images auto-hide. |
| `transcript` | `LocalizedMap` | Yes | Chapter text per language (`hi`/`gu`/`en`). `\n` = line break within a paragraph; `\n\n` = new paragraph. Safe HTML allowed (stripped automatically for TTS). |

---

## 9. `updateBannerMessage.json`
- **Path**: `src/assets/mock/updateBannerMessage.json`
- **Status**: **Optional** (consolidated announcement banner on Dashboard).
- **Root**: Array of `BannerItem` objects.

| Attribute | Type | Required | Conditions / Rules |
| :--- | :--- | :--- | :--- |
| `id` | `string` | No | Unique ID (auto-generated if omitted). |
| `order` | `number` | No | Ascending sort order (default `999`). **Note**: `isDefault: true` always sorts first above dated banners. |
| `isEnabled` | `boolean` | No | Default `true`. `false` skips the banner. |
| `isDefault` | `boolean` | No | `true` (or `date: "default"`) shows the banner every day. |
| `isNew` | `boolean` | No | `true` shows a `NEW` badge before the message. |
| `date` | `string` (date) | No | Exact single-day match (`"YYYY-MM-DD"`). |
| `startDate` | `string` (date) | No | Inclusive window start (`"YYYY-MM-DD"`). |
| `endDate` | `string` (date) | No | Inclusive window end (`"YYYY-MM-DD"`). If none of `date`/`startDate`/`endDate`/`isDefault` are set, the banner will not show. |
| `message` | `LocalizedMap` | Yes | Supports Safe HTML (e.g., `<b>...</b>`). |
| `targetBookId` | `string` | No | Safe ID. Adds CTA button to `/chapters/:bookId` (or `/reader` if `targetChapterId` is also set). |
| `targetChapterId` | `string` | No | Safe ID. Paired with `targetBookId`. |
| `url` | `string` | No | Internal route (`"/tippani"`) or external `https://` URL (ignored if `targetBookId` is set). |
| `actionLabel` | `LocalizedMap` | No | CTA button text; defaults to `ui_translations.read_now`. |

---

## 10. `advertisement.json`
- **Path**: `src/assets/mock/advertisement.json`
- **Status**: **Optional** (sticky bottom Dashboard carousel, rotates every 7s; ad images cached offline on device).
- **Root**: Array of `AdvertisementItem` (or `{ "advertisements": [...] }`).

| Attribute | Type | Required | Conditions / Rules |
| :--- | :--- | :--- | :--- |
| `id` | `string` \| `number` | No | Unique ad ID (auto-generated if omitted). |
| `uniqueName` | `string` | Yes* | *Required if `imagePath` is empty. Used as `alt` text and default path `images/advertisement/<uniqueName>`. |
| `order` | `number` | No | Ascending carousel order. |
| `isEnabled` | `boolean` | No | Default `true`. `false` skips the ad. |
| `fromDate` | `string` (date) | No | Aliases: `from_date`, `startDate`. Inclusive start date. |
| `toDate` | `string` (date) | No | Aliases: `to_date`, `endDate`. Inclusive end date. |
| `url` | `string` | No | Click target: internal `"/route"` or external `https://` URL. |
| `imagePath` | `string` (path) | No | Alias: `image_path` (e.g., `"images/advertisement/banner_1.jpg"`). |

---

## 11. `notification_schedules.json`
- **Path**: `src/assets/mock/notification_schedules.json`
- **Status**: **Optional** (mobile local notifications + date-matched events in Tippani).
- **Root**: Array of `NotificationSchedule` objects.

| Attribute | Type | Required | Conditions / Rules |
| :--- | :--- | :--- | :--- |
| `id` | `number` | Yes | Unique integer ID (required by Android/iOS). |
| `isEnabled` | `boolean` | Yes | `false` skips scheduling and hides from Tippani. |
| `title` | `LocalizedMap` | Yes | Notification title (and Tippani event title). |
| `body` | `LocalizedMap` | Yes | Notification body (and Tippani event description). |
| `date` | `string` (date) | No | If set (`"YYYY-MM-DD"`): one-time notification (scheduled only if in the future) and shown in Tippani on that date. If omitted: daily recurring notification. |
| `hour` | `number` (0–23) | Yes | Defaults to `8` (dated) or `7` (daily) if omitted. |
| `minute` | `number` (0–59) | Yes | Defaults to `0` (dated) or `30` (daily) if omitted. |
| `repeatsDaily` | `boolean` | No | Used when `date` is omitted (default `true`). |
| `targetBookId` | `string` | No | Safe ID. Opens book/chapter when user taps notification. |
| `targetChapterId` | `string` | No | Safe ID. Opens reader directly when paired with `targetBookId`. |

---

## 12. `about_info.json`
- **Path**: `src/assets/mock/about_info.json`
- **Status**: **Optional** (powers the About Us page).

| Attribute | Type | Required | Conditions / Rules |
| :--- | :--- | :--- | :--- |
| `description` | `LocalizedMap` | Yes | Main About text (`\n` creates line breaks). |
| `contactEmail` | `string` | No | Renders clickable `mailto:` pill if non-empty. |
| `websiteUrl` | `string` (URL) | No | Must be `https://`; hidden if empty or invalid. |
| `feedback_links` | `LocalizedMap` | No | Must be `https://`; renders **Submit Feedback** CTA button. |
| `credits` | `string` \| `LocalizedMap` \| `array` | No | Optional Credits box (hidden if omitted). Accepts a plain string, a `LocalizedMap`, or an array of strings / `{ role, title, name }` objects. |

---

## 13. Tippani Calendar (`calender/<year>/<month>.json`)
- **Path**: `src/assets/mock/calender/<year>/<month>.json`
- **Status**: **Optional** (folder name is strictly **`calender`**; lowercase month filename `january.json` … `december.json`; cached offline per month in `Preferences`).

| Attribute | Type | Required | Conditions / Rules |
| :--- | :--- | :--- | :--- |
| `year` | `number` | Yes | 4-digit year (e.g., `2026`). |
| `month` | `number` (1–12) | Yes | Month number (`1` = January … `12` = December). |
| `monthName` | `string` | No | Lowercase month name (e.g., `"december"`). |
| `hinduMonth` | `LocalizedMap` \| `string` | No | Displayed under the Gregorian month header. |
| `days` | `array` | Yes | Array of day entries (`1`–`31`). |
| `days[].id` | `string` (date) | No | `"YYYY-MM-DD"` (used for multi-day range events). |
| `days[].day` | `number` (1–31) | Yes | Gregorian day of the month. |
| `days[].hinduDay` | `LocalizedMap` \| `string` | No | Full tithi name (shown in selected-date chip). |
| `days[].hinduTithiShort` | `LocalizedMap` \| `string` | No | Compact grid cell label (e.g., `"कृ. 8"`). |
| `days[].shortLabel` | `LocalizedMap` \| `string` | No | Generic grid label (e.g., `"Exam"`) when no tithi is set. |
| `days[].paksha` | `string` | No | `"shukla"`/`"sudi"`/`"शुक्ल"`/`"સુદ"` or `"krishna"`/`"vadi"`/`"कृष्ण"`/`"વદ"` (colors tithi text). |
| `days[].isHighlighted` | `boolean` | No | Alias: `highlight`. `true` adds gold highlight to the date cell. |
| `days[].events` | `array` | No | Array of plain strings or event objects below: |
| `days[].events[].id` | `string` | No | Unique event ID. |
| `days[].events[].title` | `LocalizedMap` \| `string` | Yes | Event title. |
| `days[].events[].description` | `LocalizedMap` \| `string` | No | Event description. |
| `days[].events[].time` | `string` | No | Optional time badge (e.g., `"10:00 AM"`). |
| `days[].events[].category` | `string` | No | Optional category tag (e.g., `"utsav"`, `"exam"`). |
| `days[].events[].color` | `string` (hex) | No | Optional badge border/text color. |
| `days[].events[].endDate` | `string` (date) | No | `"YYYY-MM-DD"` for multi-day range events. |
| `days[].events[].targetBookId` | `string` | No | Makes event card clickable to open a book/chapter. |
| `days[].events[].targetChapterId` | `string` | No | Opens a specific chapter in `ReaderPage`. |

---

## 14. `capacitor.config.json` (App Repo Root)
- **Status**: **Mandatory** (stamped automatically by Android & iOS CI workflows).

| Attribute | Type | Required | Conditions / Rules |
| :--- | :--- | :--- | :--- |
| `appId` | `string` | Yes | Reverse-domain package/bundle ID (e.g., `"com.pushtiprakash.reader"`). |
| `appName` | `string` | Yes | Native launcher display name. |
| `webDir` | `string` | Yes | Angular production output folder (`"dist/app/browser"`). |
| `plugins.LocalNotifications.smallIcon` | `string` | No | Android monochrome notification icon (`"ic_stat_notify"`). |
| `plugins.LocalNotifications.iconColor` | `string` (hex) | No | Default notification accent color (`"#8B2635"`). |

---

## 15. `cors.json` (App Repo Root)
- **Status**: **Optional** (Firebase Storage / GCS CORS policy; only needed if using Firebase provider).

| Attribute | Type | Required | Conditions / Rules |
| :--- | :--- | :--- | :--- |
| `[].origin` | `string[]` | Yes | Allowed origins (`["*"]` for public read CDN). |
| `[].method` | `string[]` | Yes | Allowed HTTP methods (`["GET", "HEAD"]` for audio probe/streaming). |
| `[].maxAgeSeconds` | `number` | No | Preflight cache duration in seconds (`3600`). |
| `[].responseHeader` | `string[]` | No | Headers exposed for MP3 byte-range seeking (`Accept-Ranges`, `Content-Range`, `Content-Length`, `Content-Type`, `Cache-Control`). |

---

## 16. `database.rules.json` (App Repo Root)
- **Status**: **Optional** (Firebase Realtime Database rules; only needed if using Firebase provider).

| Attribute | Type | Required | Conditions / Rules |
| :--- | :--- | :--- | :--- |
| `rules` | `object` | Yes | Default deny at root (`.read: false`, `.write: false`). |
| `rules.app_config` | `object` | No | Public read; admin-only write; validates required keys and hex theme colors. |
| `rules.tenants.$clientKey.app_config` | `object` | No | Per-tenant public read; admin or matching `clientKey` token write; same schema validation. |
