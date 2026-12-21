# Project Rules — Sambalpur Wushu District Association

Read this file at the start of every session before editing code.

## 1. Current Milestone Scope
- **Milestones 1–3 (Active & Connected):**
  - **Public Visitor Portal (`client/src/modules/public/`):** Complete visitor website including `/privacy` (DPDP Act 2023) and live `/contact` enquiry submission.
  - **Backend API & MongoDB (`server/`):** Express 5 + Mongoose backend with per-section collections, `/api/enquiries`, multi-user RBAC, audit logs, session revocation, Helmet CSP, and CSRF protection.
  - **Admin Portal (`client/src/modules/admin/`):** Authentication, forced first-login password setup, forgot-password OTP/link recovery, dynamic roles, granular permission matrix, user management, enquiries inbox, site settings, and audit logs.

## 2. Folder Architecture & Boundaries
- `client/src/modules/public/` — Visitor-facing pages and visitor-specific components only. Never mix admin features here.
- `client/src/modules/admin/` — Admin authentication, password reset, and RBAC-protected management panels.
- `client/src/shared/` — Reusable UI components (`components/`), custom hooks (`hooks/`), permission checks (`permissions/`), pure helpers & security guards (`utils/`), and navigation/category constants (`constants/`). Never duplicate code across modules.
- `client/src/types/` — Dedicated TypeScript types per content area (`NewsItem`, `EventItem`, `GalleryAlbum`, `Dojo`, `Member`, `Recognition`, `AchievementItem`, `Faq`, `TestimonialItem`, `PrivacyPolicyData`, `AuthUser`, `RbacRole`) and the `ContentArea` union. Never use a catch-all generic `Entry` type or plain strings for content area identifiers.
- `client/src/services/` — Split async domain adapters (`newsService.ts`, `eventsService.ts`, `galleryService.ts`, `dojosService.ts`, `membersService.ts`, `achievementsService.ts`, `recognitionsService.ts`, `testimonialsService.ts`, `siteContentService.ts`, `mediaService.ts`, `enquiryService.ts`, `authService.ts`, `rbacService.ts`, `adminContentService.ts`). Every exported data function must be `async` returning a `Promise`. **Only `services/` may import from `data/`, and `services/` and `data/` never import from `modules/` or `shared/` UI folders.**
- `client/src/config/` — Real app configuration & environment config (`env.ts`, `siteSettings.ts`). Only limits, cooldowns, toggles, and display counts stay in `siteSettings.ts`.
- `client/src/data/` — Structured visitor content records with real `id`s and ISO dates (`YYYY-MM-DD`, with `startDate`/`endDate` for event ranges). Components must **never** hardcode visitor sentences, headings, contact details, names, or counts.
- `client/src/styles/` — Ordered CSS partials imported by `src/index.css`.

## 3. Coding, UI, Routing & Media Rules
- **File size limit (enforced by CI):** Every `.ts`, `.tsx`, and `.css` file inside `client/src/` must stay `<= 400` lines (target `<= 350`). Split cleanly by domain when growing.
- **TypeScript strictness:** No `any` (`typescript/no-explicit-any`), no unused variables/imports, descriptive file and symbol names.
- **Primary styling approach:** Use **pure custom CSS** in `client/src/styles/*.css` only (ordered partials using theme tokens inside `styles/tokens.css`, with CSS reset/element defaults inside `@layer base` and exact import order preserved in `src/index.css`). Tailwind is removed — do not reinstall or mix Tailwind utility classes.
- **Async UI loading:** All pages and data sections read via `useAsyncData()` + domain services and show accessible loading and error states (with a `"Try again"` button).
- **Record keys & plain records:** Every data record has a unique `id`, and every rendered record list uses `key={item.id}`. Store gallery albums and content collections as explicit plain records rather than code-generated loops.
- **Dates:** Store all dates as ISO strings (`YYYY-MM-DD`, or `startDate`/`endDate` for multi-day ranges). Format only for display via `shared/utils/dates.ts`; never call `Date.parse()` on display text.
- **Images & lazy loading:** Store images as compressed WebP under `client/public/images/<section>/` (`<= 200 KB` for backgrounds/hero, `<= 100 KB` for cards), resolve URLs through `mediaService.getImageUrl()`, load backdrops lazily with `<SectionBackdrop>`, and never use inline `style={{ backgroundImage }}`. Only the hero image loads eagerly with `fetchPriority="high"`.
- **Routing & code splitting:** Use `react-router-dom` `<BrowserRouter>` and `<Link>`. Load every page except `HomePage` with `React.lazy` and `Suspense`. Keep filter, search, and tab state inside each page via `useSearchParams`, not in `App.tsx`.
- **Single responsibility:** Keep components focused on one job; keep validation, routing, date formatting, and service calls in `shared/utils/` and `services/`.
- **Accessibility & ARIA roles:** Use ARIA roles only when the complete widget pattern is built (for example, tabs require tab panels, `aria-controls`, and arrow-key navigation); otherwise use plain semantic buttons with `aria-pressed` or links with `aria-current`.

## 4. Permission Rules (SOP 5c)
- **Check permissions, never role names.** Code like `if (role === 'admin')` is strictly forbidden.
- Use `hasPermission(subject, permission)` from `client/src/shared/permissions/permissions.ts`.
- Frontend checks only control UI visibility; every protected action is also enforced on the backend (`server/src/auth/permissions.js`) via `requireAuth`, `requirePermission()`, `requireSuperAdmin`, and audit logging (`AuditLog`).

## 5. Frontend, Privacy & Server Security Rules
- **No secrets or personal emails in frontend code or repo.** Use `client/.env.example` and `server/.env.example`; never commit `.env`. Keep official association placeholder emails in client data/UI.
- **No unsafe HTML/script execution:** `dangerouslySetInnerHTML`, `eval`, `innerHTML`, and `javascript:` / `data:` / protocol-relative (`//`) URLs are forbidden. Validate URLs with `isSafeUrl()` (client) and `isSafeMediaOrLink()` (server).
- **External links & iframes:** All `target="_blank"` links must include `rel="noopener noreferrer"`; embeds use restrictive `referrerPolicy="strict-origin-when-cross-origin"` and `sandbox` attributes.
- **HTTP, CSRF, Sessions & DB Fail-Safe:** Configure `helmet` strict CSP and `trust proxy` (`1`); require `Origin` match + `X-Requested-With: fetch` on state-changing admin/logout/password-change routes; revoke logged-out `sid`s server-side via `RevokedSession`; enforce bounded `express-rate-limit` stores; and fail with `503 Service Unavailable` when MongoDB is disconnected outside `NODE_ENV=test`.
- **India DPDP Act 2023 Compliance & Honest Form Feedback:** Never show a success message unless the backend server confirmed saving it (`/api/enquiries`). Require explicit un-prechecked enquiry consent (`consentAccepted === true`) validated on client & server, link `/privacy`, and never publish personal phone numbers, addresses, or dates of birth of minor athletes. Validate all inputs again on the server (`server/`), enforce CORS origin (`CLIENT_URL`, no trailing slash) and JSON body size limits (`100kb`), and never leak raw stack traces to callers.

## 6. Verification & Git Rules
- Run the combined root CI command before every commit and pull request:
  ```bash
  npm run ci
  ```
  (`npm --prefix client run ci && npm --prefix server run ci`: linting, formatting, 400-line size check, typecheck, Vitest + Node server tests, and Vite build).
- Minimum tests required in `client/src/__tests__/`: input validation, consent & URL safety, permission checks, ISO date parsing/formatting, org-tree hierarchy, routing helpers, async services, RBAC services, and data integrity; plus server tests in `server/src/routes/` (`health.test.js`, `auth.test.js`, `content.test.js`, `rbac.test.js`).
- **One branch and one pull request per kind of work** (review fixes, new features, and design changes never share a branch), small focused commits, never push directly to `main`, and review pull requests against `AGENTS.md` in a fresh session before merging.
