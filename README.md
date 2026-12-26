# Sambalpur Wushu District Association

Official web platform for the **Sambalpur Wushu District Association** (Odisha, India), featuring the public visitor portal, India DPDP Act 2023 privacy safeguards, live Express + MongoDB content and enquiry APIs, and an RBAC-protected Admin Workspace.

## Tech Stack
- **Frontend (`client/`):** React 19, TypeScript 5.7, Vite 8, React Router (`<BrowserRouter>`), pure custom CSS partials (`client/src/styles/*.css`), Vitest, Oxlint, Oxfmt
- **Backend (`server/`):** Node.js, Express 5, Helmet (CSP & security headers), express-rate-limit, MongoDB + Mongoose, scrypt/HMAC-SHA256 `HttpOnly` sessions with server-side logout revocation, CSRF header/origin checks, audit logging, and Resend / Nodemailer email recovery

## Folder Structure (What Goes Where)

```text
wushu-sambalpur/
├── AGENTS.md                           # Project & security rules read before editing code
├── README.md                           # Project overview, folder map, setup, and CI guide
├── package.json                        # Root scripts (`npm test`, `npm run ci`)
├── docs/
│   └── architecture-and-milestones.md  # SOP architecture, permissions matrix, and milestones
├── client/                             # Frontend application (Vite + React + TypeScript)
│   ├── .env.example                    # Frontend environment variable template
│   ├── .oxlintrc.json                  # Strict linting (react, typescript, jsx-a11y, security)
│   ├── public/                         # Compressed WebP assets & favicon
│   └── src/
│       ├── main.tsx                    # `<BrowserRouter>` entrypoint
│       ├── App.tsx                     # Lazy-loaded routes including `/privacy`, `/login`, `/admin`
│       ├── index.css                   # Ordered CSS partials (pure custom CSS, no Tailwind)
│       ├── modules/
│       │   ├── public/                 # Visitor pages (Home, About, Wushu, News, Events, Gallery, Achievements, Dojos, Members, Recognitions, Testimonials, FAQs, Contact, Privacy, Detail)
│       │   └── admin/                  # Login, Password Reset, and RBAC Admin Workspace
│       ├── shared/                     # Reusable UI, hooks, permissions (`hasPermission`), constants, validation & security utils
│       ├── services/                   # Split async adapters (`newsService`, `eventsService`, `galleryService`, `dojosService`, `membersService`, `achievementsService`, `recognitionsService`, `testimonialsService`, `siteContentService`, `mediaService`, `enquiryService`, `authService`, `rbacService`, `adminContentService`)
│       ├── config/                     # Environment & site display config (`env.ts`, `siteSettings.ts`)
│       ├── data/                       # Typed seed content records, schemas, privacy policy & site contact
│       ├── styles/                     # Pure CSS partials (`<= 400` lines each)
│       └── __tests__/                  # Vitest unit & service tests
└── server/                             # Express 5 + MongoDB backend
    ├── .env.example                    # Backend env template (`PORT`, `MONGODB_URI`, `CLIENT_URL`, `AUTH_SECRET`, `RESEND_API_KEY`, etc.)
    ├── scripts/run-tests.mjs           # Cross-platform test runner (`NODE_ENV=test`)
    └── src/
        ├── index.js                    # Startup env validation, DB connection & bootstrap
        ├── app.js                      # Helmet CSP, `trust proxy`, CORS, CSRF middleware & route mounting
        ├── auth/                       # Passwords, HMAC tokens & revocation, RBAC store, permissions, audit logger, rate limiters & mailer
        ├── content/                    # Per-section MongoDB store, enquiry store & payload validators
        ├── models/                     # Mongoose models (`Admin`, `Role`, `AuditLog`, `RevokedSession`, `Enquiry`, `PermissionMeta`, `SiteSetting`, per-section content models)
        └── routes/                     # Public `/api/health`, `/api/content`, `/api/enquiries`, `/api/auth`, and protected `/api/admin/*` routes + Node test suites
```

## Quick Start

### 1. Environment Setup
- Copy `client/.env.example` to `client/.env` (optional for local defaults).
- Copy `server/.env.example` to `server/.env` and configure `MONGODB_URI`, `CLIENT_URL`, `AUTH_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, and optionally `RESEND_API_KEY` / SMTP settings.

### 2. Run Locally (`client/` & `server/`)
```bash
npm --prefix server install
npm --prefix client install

# Terminal 1 (API on http://localhost:4000)
npm run dev:server

# Terminal 2 (Frontend on http://localhost:5174)
npm run dev:client
```

### 3. Tests & Full CI Pipeline
```bash
# Run both client Vitest suite and server Node tests
npm test

# Run full lint, format check, 400-line size check, typecheck, tests, and Vite build
npm run ci
```

## Security & DPDP Act 2023 Safeguards
- **HTTP & Transport Security:** `helmet` strict Content Security Policy (allowing Google Fonts and sandboxed Google Maps embeds), `trust proxy` (`1`), fail-fast production startup env validation, and `HttpOnly` `SameSite=Lax` signed cookies with server-side `sid` revocation on logout (`RevokedSession`).
- **CSRF & Rate Limiting:** `Origin` verification + required `X-Requested-With: fetch` header on `/api/admin/*`, `/api/auth/logout`, and `/api/auth/change-password`; bounded `express-rate-limit` stores on auth recovery/login and enquiry endpoints.
- **URL & Input Validation:** Protocol-relative (`//`), `javascript:`, and `data:` URLs rejected across both `client` (`isSafeUrl`) and `server` (`isSafeMediaOrLink`). MongoDB unavailability outside `NODE_ENV=test` fails safely with `503 Service Unavailable`.
- **India DPDP Act 2023:** Dedicated `/privacy` policy page, mandatory un-prechecked `consentAccepted` consent checkbox on enquiry submission (validated client & server), neutral placeholder emails, and minor-athlete data guardrails inside the Admin record form.
- **Static Host Headers on Deploy:** Express `helmet` protects API responses on Render/Node; [client/vercel.json](client/vercel.json) enforces matching security headers (`Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Cross-Origin-Opener-Policy`) and SPA rewrites on Vercel.

## Production Deployment (Render + Vercel)
1. **Backend on Render ([render.yaml](render.yaml)):**
   - Create a Web Service from this repo using Blueprint (`render.yaml`) or Root Directory `server` (`npm ci` / `npm start`, health check `/api/health`).
   - Set secret env vars: `MONGODB_URI`, `CLIENT_URL` (your Vercel URL, no trailing slash), `AUTH_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, `RESEND_API_KEY`, `RESEND_FROM`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, and `GOOGLE_CLIENT_ID`.
   - `TRUST_PROXY=1` and `COOKIE_SAME_SITE=none` are preconfigured in `render.yaml` for HTTPS reverse-proxy rate limiting and cross-domain admin cookies (`vercel.app` -> `onrender.com`).
2. **Frontend on Vercel ([client/vercel.json](client/vercel.json)):**
   - Import the repo on Vercel with **Root Directory** set to `client` (Framework Preset: Vite).
   - Set `VITE_API_BASE_URL=https://<your-render-service>.onrender.com/api` and (if using Google Sign-In) `VITE_GOOGLE_CLIENT_ID`.
   - Add your Vercel URL to `Authorized JavaScript origins` in Google Cloud OAuth and to `CLIENT_URL` on Render.
