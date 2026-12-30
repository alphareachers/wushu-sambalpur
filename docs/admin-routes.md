# Auth & Admin Route Reference

All `/api/admin/*` routes and state-changing `/api/auth/logout`, `/api/auth/change-password`, and `/api/auth/google` endpoints enforce CSRF protection (`Origin` header match against `CLIENT_URL` plus `X-Requested-With: fetch`). Protected admin endpoints require a valid signed session cookie (`requireAuth`) and reject accounts with incomplete `mustChangePassword` status.

## Authentication & Recovery (`/api/auth`)

| Method | Path | Protection / Rate Limit | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/auth/login` | `loginLimiter` (IP + email) | Email/password login, sets `HttpOnly` session cookie |
| `GET` | `/api/auth/google/config` | Public | Returns Google Sign-In enabled flag and client ID |
| `POST` | `/api/auth/google` | CSRF + `loginLimiter` | Google Identity Services ID token verification |
| `GET` | `/api/auth/me` | Session cookie | Returns current session user & enforces 30m idle timeout |
| `POST` | `/api/auth/logout` | CSRF | Revokes `sid` server-side via `RevokedSession` and clears cookie |
| `POST` | `/api/auth/change-password` | CSRF + `requireAuth` | Updates password and revokes older session tokens |
| `POST` | `/api/auth/forgot-password` | `forgotPasswordLimiter` | Sends single-use token link and 6-digit recovery OTP |
| `POST` | `/api/auth/reset-password` | `resetPasswordLimiter` | Completes reset via token or email + 6-digit OTP |
| `POST` | `/api/auth/accept-invite` | Public (invite token) | Sets first password for invited administrator accounts |

## Admin Overview & Schema Metadata (`/api/admin`)

| Method | Path | Required Permission | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/admin/overview` | `requireAuth` (+ optional section `.view` / `dashboard.overview`) | Dashboard metrics, trends, and permitted module counts |
| `GET` | `/api/admin/meta` | `requireAuth` | Centralized section field limits, validation rules, and permission names |

## Admin Content Sections (`/api/admin/content`)

Supported sections: `news`, `events`, `gallery`, `dojos`, `members`, `recognitions`, `testimonials`, `faqs`.

| Method | Path | Required Permission | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/admin/content/:section` | `<section>.view` (`SECTION_PERMISSIONS`) | List admin records (plus pending flags on `testimonials`) |
| `POST` | `/api/admin/content/:section` | `<section>.create` (or `gallery.upload_videos` for video albums) | Create validated section record; visitor testimonials cannot be admin-created |
| `PUT` | `/api/admin/content/:section/:id` | `<section>.edit` (plus `gallery.upload_videos` if adding gallery video) | Update section record |
| `PATCH` | `/api/admin/content/:section/:id/visibility` | `<section>.unpublish` / `<section>.publish` / `<section>.hide` | Toggle public visibility (approves pending testimonials) |
| `PATCH` | `/api/admin/content/:section/:id/notice` | `notices.manage` (checked in `enforceNoticePermission`) | Set `noticeDisplay` (`auto`, `show`, `hide`) on `news`/`events` |
| `DELETE` | `/api/admin/content/:section/:id` | `<section>.delete` | Delete section record |

## Admin Users (`/api/admin/users`)

| Method | Path | Required Permission | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/admin/users` | `admins.view` | List admins filtered by actor hierarchy visibility |
| `POST` | `/api/admin/users` | `admins.create`, `admins.assign_role` | Invite or directly provision administrator within `canGrant` bounds |
| `POST` | `/api/admin/users/:id/resend-invite` | `admins.create` | Regenerate 48-hour invite activation email |
| `PATCH` | `/api/admin/users/:id` | `admins.edit` (+ `admins.assign_role` / `admins.deactivate` as needed) | Update profile, role, active state, or email (alerts old email) |
| `DELETE` | `/api/admin/users/:id` | `admins.delete` | Delete account within `canGrant` bounds |

## Roles, Permissions, Settings, Audit, Media & Enquiries

| Method | Path | Required Permission | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/admin/roles` | `roles.view` | List roles visible to the actor tier |
| `GET` | `/api/admin/roles/:id` | `roles.view` | Inspect role details |
| `POST` | `/api/admin/roles` | `roles.create` | Create custom role (plus optional initial user) within `canGrant` |
| `PUT` | `/api/admin/roles/:id` | `roles.edit` | Update custom role permissions or metadata |
| `DELETE` | `/api/admin/roles/:id` | `roles.delete` | Delete non-system unassigned role |
| `GET` | `/api/admin/permissions` | `permissions.view` | List permission registry & role counts |
| `PATCH` | `/api/admin/permissions/:key/meta` | `requireSuperAdmin`, `permissions.edit_meta` | Edit permission display label and description |
| `PUT` | `/api/admin/permissions/:key/roles` | `permissions.assign`, `permissions.remove` | Update role assignments for a permission key |
| `GET` | `/api/admin/audit-logs` | `audit.view` | Query security and administrative audit logs |
| `GET` | `/api/admin/settings` | `settings.view` | Fetch site settings (sponsor visibility, contact details) |
| `PUT` | `/api/admin/settings` | `settings.edit` | Update site settings |
| `GET` | `/api/admin/enquiries` | `enquiries.view` | List submitted visitor enquiries |
| `PATCH` | `/api/admin/enquiries/:id` | `enquiries.manage` | Update enquiry status (`new`, `in_review`, `resolved`) or notes |
| `DELETE` | `/api/admin/enquiries/:id` | `enquiries.delete` | Delete enquiry record |
| `GET` | `/api/admin/media/status` | `requireAuth` | Check Cloudinary configuration status |
| `POST` | `/api/admin/media/sign` | Section `create`/`edit` or `gallery.upload_images` / `gallery.upload_videos` | Generate short-lived Cloudinary upload signature |
