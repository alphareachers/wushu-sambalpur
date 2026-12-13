# Project Rules — Sambalpur Wushu District Association

Read this file at the start of every session before editing code.

## 1. Current Milestone Scope
- **Milestone 1 (Active):** Visitor-facing website only (`client/src/modules/public/`). Do **not** build admin UI yet.
- **Milestone 2 (Planned):** Connect `client/src/services/` adapters to Express + MongoDB endpoints in `server/`.
- **Milestone 3 (Planned):** Add `client/src/modules/admin/` (and editor/media roles) behind backend-enforced permissions.

## 2. Folder Architecture Rules
- `client/src/modules/public/` — Visitor-facing pages and visitor-specific components only. Never mix future admin features here.
- `client/src/shared/` — Reusable UI components (`components/`), permission checks (`permissions/`), pure helpers & security guards (`utils/`), and navigation constants (`constants/`). Never duplicate code across modules.
- `client/src/services/` — Vendor-independent adapters (`contentService.ts`, `enquiryService.ts`). Pages and components must call services, never raw `fetch` or provider SDKs directly.
- `client/src/config/` — App settings and environment config (`env.ts`, `siteSettings.ts`). Limits, toggles, contact info, and display counts live here—not hardcoded in UI components.
- `client/src/data/` — Structured content data store (ready to swap for database/CMS in Milestone 2).
- `client/src/styles/` — Ordered CSS partials imported by `src/index.css`.

## 3. Coding Standards
- **File size limit:** Every `.ts`, `.tsx`, and `.css` file inside `client/src/` must stay `<= 400` lines (target `<= 350`). Split cleanly by domain when growing.
- **TypeScript strictness:** No `any` (`typescript/no-explicit-any`), no unused variables/imports, descriptive file and symbol names.
- **Tailwind CSS v4 + CSS layers:** Put global element defaults inside `@layer base` in `styles/tokens.css`; preserve exact CSS import order in `src/index.css`.
- **Single responsibility:** Keep components focused on one job; keep validation, routing, and service calls in `shared/utils/` and `services/`.

## 4. Permission Rules (SOP 5c)
- **Check permissions, never role names.** Code like `if (role === 'admin')` is strictly forbidden.
- Use `hasPermission(subject, permission)` from `client/src/shared/permissions/permissions.ts`.
- Frontend checks only control UI visibility; every protected action must also be enforced on the backend (`server/`) once Milestone 2/3 endpoints are added.

## 5. Frontend Security Rules
- **No secrets in frontend code or repo.** Use `client/.env.example` and `server/.env.example`; never commit `.env`.
- **No unsafe HTML/script execution:** `dangerouslySetInnerHTML`, `eval`, `innerHTML`, and `javascript:` URLs are forbidden. Validate dynamic URLs with `isSafeUrl()`.
- **External links & iframes:** All `target="_blank"` links must include `rel="noopener noreferrer"`; embeds use restrictive `referrerPolicy` and `sandbox` attributes.
- **Form input validation & rate limiting:** Validate length, format, and submission cooldowns in `shared/utils/security.ts` and `services/enquiryService.ts`. Never display raw stack traces or internal errors to users.

## 6. Verification & CI Rules
- Before finishing any change, run the single CI command in `client/`:
  ```bash
  npm run ci
  ```
  (`oxlint src && tsc --noEmit && vitest run && vite build`)
- Minimum tests required in `client/src/__tests__/`: input validation & URL safety, permission checks, date parsing, org-tree hierarchy, and data integrity.
- Never push directly to `main`; develop features on dedicated branches (`feature/<name>`, `fix/<name>`) and review in a fresh session.
