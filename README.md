# Sambalpur Wushu District Association

Official web platform for the **Sambalpur Wushu District Association** (Odisha, India).  
Currently at **Milestone 1: Complete Visitor Website** (all public visitor pages built cleanly before backend/admin integration).

## Tech Stack
- **Frontend (`client/`):** React 19, TypeScript 5.7, Vite 8, Tailwind CSS v4, Vitest, Oxlint, Oxfmt
- **Backend (`server/`):** Node.js, Express 5, MongoDB + Mongoose (health-check & DB foundation ready for Milestone 2)

## Folder Structure (What Goes Where)

```text
wushu-sambalpur/
├── AGENTS.md                        # Project rules read by AI agents every session
├── README.md                        # Project overview, folder map, setup, and CI guide
├── package.json                     # Root workspace script (`npm run ci`)
├── docs/
│   └── architecture-and-milestones.md  # SOP Phase 5–6 architecture, permissions matrix, and milestones
├── client/                          # Frontend application (Vite + React + TypeScript)
│   ├── .env.example                 # Frontend environment variable template
│   ├── .oxlintrc.json               # Linting rules (react, typescript, jsx-a11y, security)
│   ├── public/                      # Static images & favicon
│   └── src/
│       ├── main.tsx                 # React DOM entrypoint
│       ├── App.tsx                  # Root app shell (hash router, layout chrome, error boundary)
│       ├── index.css                # Font imports, Tailwind v4, and ordered CSS partials
│       ├── modules/
│       │   └── public/              # Visitor-facing module (Milestone 1)
│       │       ├── pages/           # One file per visitor page (Home, About, Wushu, News, Events, Gallery, Achievements, Dojos, Members, Recognitions, Testimonials, FAQs, Contact, Detail)
│       │       └── components/      # Domain components for visitor pages (about, achievements, contact, detail, events, gallery, home, members, sponsors)
│       ├── shared/                  # Shared across current & future modules (never duplicated)
│       │   ├── components/          # Reusable layout chrome (`layout/`), card grids (`cards/`), modals (`modals/`), and UI primitives (`ui/`)
│       │   ├── permissions/         # Permission types, matrix, and `hasPermission()` helper (no role-name checks)
│       │   ├── utils/               # Routing helpers (`routing.ts`) and security/validation guards (`security.ts`)
│       │   └── constants/           # Shared navigation titles, links, scroll-spy sections, and page media maps
│       ├── services/                # Vendor-independent adapters (`contentService.ts`, `enquiryService.ts`)
│       ├── config/                  # Settings & env config (`env.ts`, `siteSettings.ts`) — changeable without editing pages
│       ├── data/                    # Structured domain records (`events/`, `gallery/`, `dojos/`, `about/`, `wushu/`, `news.ts`, `achievements.ts`, `members.ts`, `recognitions.ts`)
│       ├── styles/                  # Modular CSS partials (`<= 400` lines each) in strict cascade order
│       └── __tests__/               # Vitest unit tests (security, permissions, date parser, org tree, content integrity)
└── server/                          # Express + MongoDB backend (foundation for Milestone 2 & 3)
    ├── .env.example                 # Backend environment variable template (`PORT`, `MONGODB_URI`, `CLIENT_URL`)
    └── src/
        ├── index.js                 # Express bootstrap & MongoDB connection
        ├── config/db.js             # Mongoose `connectDB()` helper
        └── routes/health.js         # `/api/health` endpoint
```

## Quick Start

### 1. Environment Setup
- Copy `client/.env.example` to `client/.env` (optional for local defaults).
- Copy `server/.env.example` to `server/.env` and set your `MONGODB_URI`.

### 2. Install & Run Frontend (`client/`)
```bash
cd client
npm install
npm run dev
```
Local preview runs at `http://localhost:5174/`.

### 3. Single CI Command (Lint + Typecheck + Tests + Build)
Run from either the repo root or `client/`:
```bash
npm run ci
```

## Coding & Security Standards
- **400-line cap:** No `.ts`, `.tsx`, or `.css` file in `client/src/` exceeds 400 lines.
- **Settings over hardcoding:** Display counts, ticker toggle, office contact info, and enquiry topics live in `client/src/config/siteSettings.ts`.
- **Permission-based design:** Features check permissions (`hasPermission`), never role strings (`if (role === 'admin')` is disallowed).
- **Frontend security:** URL sanitization (`isSafeUrl`), `rel="noopener noreferrer"` on external links, sandboxed map iframe, client input validation + submission cooldown on the enquiry form, React `ErrorBoundary`, zero secrets in code, and strict `oxlint` security rules (`no-eval`, `no-script-url`, `react/no-danger`).
