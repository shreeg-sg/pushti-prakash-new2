PushtiPrakash / White-Label Reader — Complete JSON Configuration Guide
​Quick personal reference for all 16 configurable JSON files across the app and media repositories.
​Common Conventions
​LocalizedMap: { "hi": "...", "gu": "...", "en": "..." } — fallback order in code: activeLang → hi → gu → en → first available value.
​Safe ID: Letters, numbers, _, and - only (^[a-zA-Z0-9_-]+$).
​Date format: "YYYY-MM-DD" (e.g., "2026-12-01").
​Media paths: Relative to src/assets/ (e.g., "images/logo.png") or a full https:// URL.
​Safe HTML: Allowed tags are <b>, <strong>, <i>, <em>, <u>, <br>, <span>, <p>, <ul>, <ol>, <li>, <a>. Scripts, iframes, and event handlers are stripped automatically by SecurityUtil.
​1. app_identity.json
​Path: src/assets/mock/app_identity.json
​Status: Mandatory (remote sync fails if missing or invalid).