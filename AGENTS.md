# Project Rules — Sambalpur Wushu District Association

Read this file at the start of every session before editing code.

## 1. Current Milestone Scope
- **Milestone 1 (Active):** Visitor-facing website only (`client/src/modules/public/`). Do **not** build admin UI yet.
- **Milestone 2 (Planned):** Connect `client/src/services/` adapters to Express + MongoDB endpoints in `server/`.
- **Milestone 3 (Planned):** Add `client/src/modules/admin/` (and editor/media roles) behind backend-enforced permissions.

## 2. Folder Architecture & Boundaries
- `client/src/modules/public/` — Visitor-facing pages and visitor-specific components only. Never mix future admin features here.
- `client/src/shared/` — Reusable UI components (`components/`), custom hooks (`hooks/`), permission checks (`permissions/`), pure helpers & security guards (`utils/`), and navigation/category constants (`constants/`). Never duplicate code across modules.
- `client/src/types/` — Dedicated TypeScript types per content area (`NewsItem`, `EventItem`, `GalleryAlbum`, `Dojo`, `Member`, `Recognition`, `AchievementItem`, `Faq`, `TestimonialItem`) and the `ContentArea` union. Never use a catch-all generic `Entry` type or plain strings for content area identifiers.
- `client/src/services/` — Split async domain adapters (`newsService.ts`, `eventsService.ts`, `galleryService.ts`, `dojosService.ts`, `membersService.ts`, `achievementsService.ts`, `recognitionsService.ts`, `testimonialsService.ts`, `siteContentService.ts`, `mediaService.ts`, `enquiryService.ts`). Every exported data function must be `async` returning a `Promise`. **Only `services/` may import from `data/`, and `services/` and `data/` never import from `modules/` or `shared/` UI folders.**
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
- Frontend checks only control UI visibility; every protected action must also be enforced on the backend (`server/`) once Milestone 2/3 endpoints are added.

## 5. Frontend & Server Security Rules
- **No secrets in frontend code or repo.** Use `client/.env.example` and `server/.env.example`; never commit `.env`.
- **No unsafe HTML/script execution:** `dangerouslySetInnerHTML`, `eval`, `innerHTML`, and `javascript:` URLs are forbidden. Validate dynamic URLs with `isSafeUrl()`.
- **External links & iframes:** All `target="_blank"` links must include `rel="noopener noreferrer"`; embeds use restrictive `referrerPolicy="strict-origin-when-cross-origin"` and `sandbox` attributes.
- **Honest form feedback & rate limiting:** Never show a success message unless the backend server confirmed saving it. Until Milestone 2 `/api/enquiries` exists, `submitEnquiry()` returns `ok: false` with `"Demo mode: this message is not sent anywhere yet."`. Validate all inputs again on the server (`server/`), enforce CORS origin (`CLIENT_URL`, no trailing slash) and JSON body size limits (`100kb`), and never leak raw stack traces to callers.

## 6. Verification & Git Rules
- Run the combined root CI command before every commit and pull request:
  ```bash
  npm run ci
  ```
  (`npm --prefix client run ci && npm --prefix server run ci`: linting, formatting, 400-line size check, typecheck, Vitest + Node server tests, and Vite build).
- Minimum tests required in `client/src/__tests__/`: input validation & URL safety, permission checks, ISO date parsing/formatting, org-tree hierarchy, routing helpers, async services, and data integrity; plus API health/middleware tests in `server/src/routes/health.test.js`.
- **One branch and one pull request per kind of work** (review fixes, new features, and design changes never share a branch), small focused commits, never push directly to `main`, and review pull requests against `AGENTS.md` in a fresh session before merging.
