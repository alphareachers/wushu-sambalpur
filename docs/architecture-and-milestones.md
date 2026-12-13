# Architecture Note & Milestone Plan

## 1. Future Scope (5–12 Months)
- **Milestone 1 (Current):** Complete visitor-facing website (`modules/public/`), backed by structured data in `src/data/` and accessed through `services/contentService.ts` and `services/enquiryService.ts`.
- **Milestone 2:** Replace static `data/` reads inside `services/` with REST API calls to `server/` (MongoDB Atlas via Mongoose) and Cloudinary media URLs without modifying page components.
- **Milestone 3:** Add `modules/admin/` (and role-based permissions) with authentication, audit logging, and live settings management via `config/siteSettings.ts`.

## 2. Roles × Permissions Matrix (SOP 5c Foundation)
Features always check permission keys (`hasPermission(user, 'news.publish')`), never role names (`role === 'admin'`).

| Permission | Visitor (`public`) | Media Manager | Editor | District Admin |
| :--- | :---: | :---: | :---: | :---: |
| `public.view` | Yes | Yes | Yes | Yes |
| `enquiry.submit` | Yes | Yes | Yes | Yes |
| `news.create` | — | — | Yes | Yes |
| `news.publish` | — | — | Yes | Yes |
| `events.manage` | — | — | Yes | Yes |
| `media.upload` | — | Yes | — | Yes |
| `dojos.manage` | — | — | Yes | Yes |
| `users.manage` | — | — | — | Yes |
| `settings.edit` | — | — | — | Yes |
| `audit.view` | — | — | — | Yes |

## 3. Vendor-Independent Service Adapters (SOP 5e)
- `client/src/services/contentService.ts`: Abstracts content retrieval (`getListings`, `getEntryById`, `getMedalWinners`, `getAchievementTiers`, etc.) so switching from local `data/` to `GET /api/...` requires editing only this adapter.
- `client/src/services/enquiryService.ts`: Validates, rate-limits, and dispatches contact/dojo enquiries so switching to `POST /api/enquiries` + email adapter requires editing only this service.

## 4. Configurable Settings (SOP Rule 5)
All adjustable limits and toggles live in `client/src/config/siteSettings.ts` (`tickerSettings`, `homeDisplaySettings`, `contactSettings`, `enquiryTopics`, `listingSchema`), keeping UI components purely presentational.
