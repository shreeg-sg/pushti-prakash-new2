================================================================================
PUSHTIPRAKASH / WHITE-LABEL READER — COMPLETE JSON ATTRIBUTE GUIDE
​Quick personal reference for all JSON files in the app & media repository.
Base folder in media repo: src/assets/mock/
​CONVENTIONS USED BELOW:
​LocalizedMap = { "hi": "...", "gu": "...", "en": "..." }
Fallback order in code: activeLang -> "hi" -> "gu" -> "en" -> first value.
​Safe ID      = letters, numbers, "" and "-" only (regex: ^[a-zA-Z0-9-]+$).
​Date format  = "YYYY-MM-DD" (e.g., "2026-12-01").
​Media paths  = relative to src/assets/ (e.g., "images/logo.png") OR full https:// URL.
​Safe HTML    = allowed tags: <b> <strong> <i> <em> <u> 
 <span> <p> <ul> <ol> <li> <a>.
(scripts/iframes/onclick are stripped automatically by SecurityUtil).
​================================================================================
​app_identity.json   (src/assets/mock/app_identity.json)
MANDATORY FILE — Remote sync fails if missing or invalid.
================================================================================
Attribute               | Type          | Required | Conditions / Rules
------------------------+---------------+----------+----------------------------------------
defaultAppName          | string        | YES      | Fallback app name & HTML document title.
appName                 | LocalizedMap  | YES      | Displayed in header, sidebar, splash, about.
mediaBaseUrl            | string (URL)  | NO       | Base CDN URL for images/audio/chapters.
|               |          | Falls back to environment.defaultMediaBaseUrl.
logoUrl                 | string (path) | YES      | e.g., "images/logo.png". Falls back to
|               |          | bundled assets/images/logo.png on error.
watermarkUrl            | string (path) | NO       | Background watermark; falls back to logoUrl.
developerCredit         | string        | NO       | Sidebar footer text (e.g., "© 2026 by ShreeG").
footerCredit            | string        | NO       | Alias for developerCredit if above is absent.
enableTts               | boolean       | NO       | Shorthand for features.enableTts (default true).
features                | object        | NO       | Feature toggles (all default to true):
.enableTts            | boolean       | NO       |   false = hides TTS fallback & TTS badges.
.enableAudio          | boolean       | NO       |   false = hides recorded MP3 audio playback.
.enableCalendar       | boolean       | NO       |   false = hides Tippani/Calendar in sidebar.
theme                   | object        | YES      | Hex colors (#RGB, #RRGGBB, or #RRGGBBAA):
.primary              | string (hex)  | YES      |   Toolbar, buttons, headings (default #8B2635).
.secondary            | string (hex)  | YES      |   Accents, highlights, badges (default #D4AF37).
.tertiary             | string (hex)  | YES      |   TTS badge color (default #2E5A44).
.background           | string (hex)  | YES      |   Page background (default #FFFDF9).
.surface              | string (hex)  | NO       |   Cards & list items (default #FFF8EC).
.textPrimary          | string (hex)  | NO       |   Main text color (default #2C1810).
.textSecondary        | string (hex)  | NO       |   Muted/subtitle text (default #6E4F42).
​================================================================================
2. auth_config.json   (src/assets/mock/auth_config.json)
OPTIONAL FILE — If omitted or enabled=false, login screen is skipped.
​Attribute               | Type          | Required | Conditions / Rules
------------------------+---------------+----------+----------------------------------------
enabled                 | boolean       | YES      | true = login required (if supabaseUrl &
|               |          | supabaseAnonKey are valid, non-placeholder).
tenantId                | string        | NO       | Matches Supabase tenant_id & uniqueId folder.
|               |          | Falls back to environment.clientKey.
supabaseUrl             | string (URL)  | YES*     | Required when enabled=true. Must NOT contain
|               |          | "YOUR_PROJECT_REF".
supabaseAnonKey         | string        | YES     | *Required when enabled=true (publishable key).
inactivityExpiryDays    | number        | NO       | Default 30 (minimum 1). Local + server expiry.
requireUniqueId         | boolean       | NO       | Default false.
|               |          | false (Temple/Open mode): shows Name, Email,
|               |          |   Mobile, State.
|               |          | true (College/Org mode): shows ONLY Unique ID
|               |          |   + Email (Name/Mobile/State stored as NULL).
uniqueIdSource          | "supabase" |  | NO       | Used only when requireUniqueId=true.
| "json"        |          | Default "supabase" (checks allowed_unique_ids).
|               |          | "json" checks uniqueIdJsonPath file.
uniqueIdJsonPath        | string (path) | NO       | Used when uniqueIdSource="json".
|               |          | Default "mock/<tenantId>/uniqueId.json".
uniqueIdLabel           | LocalizedMap  | NO       | Custom field label (e.g., "Roll Number").
fields                  | object        | NO       | App-level required flags (Open mode only):
.name.required        | boolean       | NO       |   Default true (mandatory in DB too).
.email.required       | boolean       | NO       |   Default true (mandatory in DB too).
.mobile.required      | boolean       | NO       |   Default false. If entered, must be 6-15 digits.
.state.required       | boolean       | NO       |   Default false. Dropdown of Indian States/UTs.
​================================================================================
3. uniqueId.json   (src/assets/mock/<tenantId>/uniqueId.json)
OPTIONAL FILE — Used ONLY when requireUniqueId=true & uniqueIdSource="json".
Root can be an array OR object with "ids" or "uniqueIds" array.
​Attribute               | Type          | Required | Conditions / Rules
------------------------+---------------+----------+----------------------------------------
tenant                  | string        | NO       | Informational tenant name.
description             | string        | NO       | Informational note.
ids (or uniqueIds)      | array         | YES      | List of allowed user objects:
[].id                 | string        | YES      |   Aliases: uniqueId, rollNo. Case-insensitive.
[].email              | string        | YES      |   Must match user's email (strict ID+Email pair).
[].active             | boolean       | NO       |   Alias: isActive. false = blocks login.
​================================================================================
4. supportedLanguages.json   (src/assets/mock/supportedLanguages.json)
Root: Array of language objects.
​Attribute               | Type          | Required | Conditions / Rules
------------------------+---------------+----------+----------------------------------------
code                    | string        | YES      | Language key used across all JSONs (hi/gu/en/mr).
name                    | string        | YES      | Native display label (e.g., "हिन्दी").
ttsLocale               | string        | YES      | BCP-47 TTS voice locale (e.g., "hi-IN", "gu-IN").
isEnabled               | boolean       | YES      | false = hidden from onboarding & settings.
|               |          | If user's active lang becomes false, app
|               |          | auto-switches to first enabled language.
​================================================================================
5. ui_translations.json   (src/assets/mock/ui_translations.json)
Root: Object mapping UI key -> LocalizedMap (72 keys total).
​Attribute               | Type          | Required | Conditions / Rules
------------------------+---------------+----------+----------------------------------------
<ui_key>                | LocalizedMap  | YES      | Must include hi, gu, en strings. If a key is
|               |          | missing, UI falls back to English default text.
|               |          | Key groups: welcome/onboarding, nav/sidebar,
|               |          | dashboard/search/offline, chapters/reader/tts,
|               |          | bookmarks, settings/font, about, tippani, login.
​================================================================================
6. books.json   (src/assets/mock/books.json)
MANDATORY FILE — Root: Array of Book catalog items (must have >= 1 book).
​Attribute               | Type          | Required | Conditions / Rules
------------------------+---------------+----------+----------------------------------------
id                      | string        | YES      | Safe ID (e.g., "book_84_varta").
order                   | number        | YES      | Ascending display sort order on Dashboard.
isVisible               | boolean       | YES      | false = hidden from Dashboard, Sidebar & routes.
coverImageUrl           | string (path) | YES      | e.g., "images/84_varta.jpg" (card watermark).
title                   | LocalizedMap  | YES      | Book title shown on card, header, sidebar.
subtitle                | LocalizedMap  | NO       | Short description shown under book title.
chapterCount            | number        | NO       | Shown on Dashboard badge before chapters load.
|               |          | Falls back to chapters.length.
chaptersUrl             | string (path) | NO       | Path to split chapter list JSON, e.g.,
|               |          | "mock/books/book_84_varta.json".
|               |          | Defaults to "mock/books/<bookId>.json".
chapters                | Chapter[]     | YES      | Set to [] for split-book loading (lazy loaded
|               |          | via chaptersUrl and cached offline).
​================================================================================
7. Split Book Chapter List   (src/assets/mock/books/<bookId>.json)
Root: Array of Chapter objects (or { "chapters": [...] }).
​Attribute               | Type          | Required | Conditions / Rules
------------------------+---------------+----------+----------------------------------------
id                      | string        | YES      | Safe ID (e.g., "ch_varta84_1").
order                   | number        | YES      | Ascending sort order & circle badge number.
isVisible               | boolean       | YES      | false = hidden from chapter list & reader.
title                   | LocalizedMap  | YES      | Chapter heading in list, sidebar & reader.
subtitle                | LocalizedMap  | NO       | Optional sub-heading under chapter title.
audioUrl                | LocalizedMap  | NO       | e.g., { "hi": "audio/file.mp3" }. If present &
|               |          | enableAudio=true, tries MP3 first; auto-falls
|               |          | back to TTS on 404/error.
durationSeconds         | number        | NO       | Optional metadata for audio duration.
contentUrl              | string (path) | NO       | Path to transcript JSON, e.g.,
|               |          | "chapters/<bookId>/<chapterId>.json".
|               |          | Auto-prefixes "mock/" if omitted.
images                  | string[]      | NO       | Optional chapter header image paths.
transcript              | LocalizedMap  | NO       | Optional inline transcript (rarely used since
|               |          | contentUrl loads from chapters/ folder).
​================================================================================
8. Chapter Content   (src/assets/mock/chapters/<bookId>/<chapterId>.json)
Loaded on demand when opening ReaderPage; cached offline in Preferences.
​Attribute               | Type          | Required | Conditions / Rules
------------------------+---------------+----------+----------------------------------------
id                      | string        | YES      | Must match chapter.id.
bookId                  | string        | NO       | Informational parent book ID.
images                  | string[]      | NO       | Header illustrations shown above text (solid,
|               |          | centered). Broken images are auto-hidden.
|               |          | Alias: "image" (single string) also supported.
transcript              | LocalizedMap  | YES      | Chapter text per language (hi/gu/en).
|               |          | Formatting rules:
|               |          | - "\n" for line break inside a paragraph.
|               |          | - "\n\n" splits into separate paragraphs.
|               |          | - Safe HTML tags allowed (stripped for TTS).
​================================================================================
9. updateBannerMessage.json   (src/assets/mock/updateBannerMessage.json)
OPTIONAL FILE — Consolidated Announcement Banner on Dashboard.
Root: Array of BannerItem objects.
​Attribute               | Type          | Required | Conditions / Rules
------------------------+---------------+----------+----------------------------------------
id                      | string        | NO       | Unique ID (auto-generated if omitted).
order                   | number        | NO       | Sort order (default 999). NOTE: isDefault=true
|               |          | ALWAYS sorts first above dated banners.
isEnabled               | boolean       | NO       | Default true. false = banner is skipped.
isDefault               | boolean       | NO       | true (or date="default") = always shown.
isNew                   | boolean       | NO       | true = displays "NEW" badge before message.
date                    | string (date) | NO       | Exact single-day match ("YYYY-MM-DD").
startDate               | string (date) | NO       | Inclusive window start ("YYYY-MM-DD").
endDate                 | string (date) | NO       | Inclusive window end ("YYYY-MM-DD").
|               |          | (If neither date/startDate/endDate/isDefault
|               |          | is set, banner will NOT display.)
message                 | LocalizedMap  | YES      | Supports Safe HTML (e.g., <b>...</b>).
targetBookId            | string        | NO       | Safe ID. Adds CTA button routing to /chapters
|               |          | (or /reader if targetChapterId is also set).
targetChapterId         | string        | NO       | Safe ID. Used together with targetBookId.
url                     | string        | NO       | Internal route ("/tippani") OR external https://
|               |          | URL (ignored if targetBookId is set).
actionLabel             | LocalizedMap  | NO       | Button text; defaults to ui_translations.read_now.
​================================================================================
10. advertisement.json   (src/assets/mock/advertisement.json)
OPTIONAL FILE — Sticky bottom carousel on Dashboard (rotates every 7s).
Root: Array of AdvertisementItem (or { "advertisements": [...] }).
Offline-first: ad images are cached on device and updated when online.
​Attribute               | Type          | Required | Conditions / Rules
------------------------+---------------+----------+----------------------------------------
id                      | string|number | NO       | Unique ad ID (auto-generated if omitted).
uniqueName              | string        | YES*     | *Required if imagePath is empty. Also used as
|               |          | img alt text & default path images/advertisement/<name>.
order                   | number        | NO       | Ascending carousel order.
isEnabled               | boolean       | NO       | Default true. false = ad is skipped.
fromDate                | string (date) | NO       | Aliases: from_date, startDate. Inclusive start.
toDate                  | string (date) | NO       | Aliases: to_date, endDate. Inclusive end.
url                     | string        | NO       | Click target: internal "/route" or https:// URL.
imagePath               | string (path) | NO       | Alias: image_path. e.g.,
|               |          | "images/advertisement/banner_1.jpg".
​================================================================================
11. notification_schedules.json   (src/assets/mock/notification_schedules.json)
OPTIONAL FILE — Local mobile notifications + Tippani date-matched events.
Root: Array of NotificationSchedule objects.
​Attribute               | Type          | Required | Conditions / Rules
------------------------+---------------+----------+----------------------------------------
id                      | number        | YES      | Unique integer ID (required by Android/iOS).
isEnabled               | boolean       | YES      | false = not scheduled and hidden from Tippani.
title                   | LocalizedMap  | YES      | Notification title (and Tippani event title).
body                    | LocalizedMap  | YES      | Notification body (and Tippani description).
date                    | string (date) | NO       | If set ("YYYY-MM-DD"): one-time notification
|               |          | (only scheduled if date+time is in the future)
|               |          | AND shown in Tippani on that date.
|               |          | If omitted: daily recurring notification.
hour                    | number (0-23) | YES      | Default 8 (dated) or 7 (daily) if omitted.
minute                  | number (0-59) | YES      | Default 0 (dated) or 30 (daily) if omitted.
repeatsDaily            | boolean       | NO       | Used when date is omitted (default true).
targetBookId            | string        | NO       | Safe ID. Opens book/chapter on notification tap.
targetChapterId         | string        | NO       | Safe ID. Opens reader directly when paired with
|               |          | targetBookId.
​================================================================================
12. about_info.json   (src/assets/mock/about_info.json)
OPTIONAL FILE — Powers the About Us page.
​Attribute               | Type          | Required | Conditions / Rules
------------------------+---------------+----------+----------------------------------------
description             | LocalizedMap  | YES      | Main About text ("\n" creates line breaks).
contactEmail            | string        | NO       | Renders clickable mailto: pill if non-empty.
websiteUrl              | string (URL)  | NO       | Must be https://. Hidden if empty/invalid.
feedback_links          | LocalizedMap  | NO       | Must be https://. Renders "Submit Feedback" CTA.
credits                 | string |      | NO       | Optional Credits box (hidden if omitted).
| LocalizedMap| |          | Accepts: plain string, LocalizedMap, or array
| array         |          | of strings / { role, title, name } objects.
​================================================================================
13. Tippani Calendar   (src/assets/mock/calender/<year>/<month>.json)
OPTIONAL FILES — Folder name is strictly "calender" (lowercase month name:
january.json .. december.json). Cached offline per month in Preferences.
If a month file is absent, a plain Gregorian calendar renders cleanly.
​Attribute               | Type          | Required | Conditions / Rules
------------------------+---------------+----------+----------------------------------------
year                    | number        | YES      | 4-digit year (e.g., 2026).
month                   | number (1-12) | YES      | Month number (1 = January .. 12 = December).
monthName               | string        | NO       | Lowercase month name (e.g., "december").
hinduMonth              | LocalizedMap  | NO       | Shown under Gregorian month header (also accepts
| or string     |          | plain string).
days                    | array         | YES      | Array of day entries (1..31):
[].id                 | string (date) | NO       |   "YYYY-MM-DD" (used for multi-day ranges).
[].day                | number (1-31) | YES      |   Gregorian day of month.
[].hinduDay           | LocalizedMap  | NO       |   Full tithi name (shown in selected-date chip).
[].hinduTithiShort    | LocalizedMap  | NO       |   Compact grid cell label (e.g., "कृ. 8").
[].shortLabel         | LocalizedMap  | NO       |   Generic grid label (e.g., "Exam") if no tithi.
[].paksha             | string        | NO       |   "shukla"/"sudi"/"शुक्ल"/"સુદ" OR
|               |          |   "krishna"/"vadi"/"कृष्ण"/"વદ" (colors tithi).
[].isHighlighted      | boolean       | NO       |   Alias: "highlight". true = gold highlight cell.
[].events             | array         | NO       |   Strings OR event objects:
[].id               | string        | NO       |     Unique event ID.
[].title            | LocalizedMap  | YES      |     Event title (or plain string).
[].description      | LocalizedMap  | NO       |     Event details (or plain string).
[].time             | string        | NO       |     Optional time badge (e.g., "10:00 AM").
[].category         | string        | NO       |     Optional tag (e.g., "utsav", "exam").
[].color            | string (hex)  | NO       |     Optional badge border/text color.
[].endDate          | string (date) | NO       |     "YYYY-MM-DD" for multi-day range events.
[].targetBookId     | string        | NO       |     Makes event card clickable -> book/chapter.
[].targetChapterId  | string        | NO       |     Opens specific chapter in ReaderPage.
​================================================================================
14. capacitor.config.json   (app repo root)
MANDATORY FILE — Native Android/iOS wrapper config (stamped by CI workflows).
​Attribute               | Type          | Required | Conditions / Rules
------------------------+---------------+----------+----------------------------------------
appId                   | string        | YES      | Reverse-domain package/bundle ID
|               |          | (e.g., "com.pushtiprakash.reader").
appName                 | string        | YES      | Native launcher app display name.
webDir                  | string        | YES      | Angular build output folder ("dist/app/browser").
plugins                 | object        | NO       | Native plugin defaults:
.LocalNotifications   | object        | NO       |
.smallIcon          | string        | NO       |     Android monochrome icon ("ic_stat_notify").
.iconColor          | string (hex)  | NO       |     Default notification accent color ("#8B2635").
​================================================================================
15. cors.json   (app repo root)
OPTIONAL FILE — Firebase Storage / GCS CORS policy (only if using Firebase).
​Attribute               | Type          | Required | Conditions / Rules
------------------------+---------------+----------+----------------------------------------
[].origin               | string[]      | YES      | Allowed origins (["*"] for public read CDN).
[].method               | string[]      | YES      | Allowed HTTP methods (["GET", "HEAD"] for audio).
[].maxAgeSeconds        | number        | NO       | Preflight cache duration in seconds (3600).
[].responseHeader       | string[]      | NO       | Headers exposed for MP3 seeking (Accept-Ranges,
|               |          | Content-Range, Content-Length, Content-Type).
​================================================================================
16. database.rules.json   (app repo root)
OPTIONAL FILE — Firebase Realtime Database rules (only if using Firebase).
​Attribute               | Type          | Required | Conditions / Rules
------------------------+---------------+----------+----------------------------------------
rules                   | object        | YES      | Root default deny (.read: false, .write: false).
.app_config           | object        | NO       | Public read; admin-only write. Validates
|               |          | required top-level keys & hex theme colors.
.tenants.$clientKey   | object        | NO       | Per-tenant public read; admin or matching
.app_config         | object        | NO       | clientKey token write; same schema validation.