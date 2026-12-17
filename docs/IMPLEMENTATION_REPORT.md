# Saandrone Internship Management — Implementation Report

## Delivery status

**Status: Enhanced review build — not a production-readiness certification.**

This is an incremental enhancement of the supplied MERN application. Existing authentication, intern lifecycle, company workspace, mentor/supervisor workspace, documents, public profile, progress, notifications, identity card, and approval-letter modules were retained in the source package. The work below adds the first integrated interview and calendar release without replacing the existing stack.

## Implemented in this build

### Branding and theme

- Retained the supplied `logo.png` and `dark_logo.png` assets.
- Kept the existing reusable `BrandLogo` component and its static imports.
- Applied the saved theme to the document root before React renders, so login and registration screens use the correct logo variant before the authenticated shell mounts.
- Added a calendar shortcut to the top navigation.

### Roles and access

- Added `interviewer` to the existing `User.role` enum.
- Preserved stored `supervisor` accounts as the existing Mentor role for backward compatibility; existing user documents are not rewritten.
- Added interviewer profile metadata fields: designation, department, industry expertise, and technical expertise.
- Added role-scoped interviewer list/create/update API endpoints and a basic admin create-account form.
- Tightened several existing intern, comments, reviews, progress, activity, and assignment endpoints so the new interviewer role cannot fall through to broad legacy queries.
- Interview/calendar API responses redact internal notes and candidate-facing assessment information where appropriate.

### Interview management

- Added interview, question-category, question-bank, and evaluation-point schemas.
- Added interviewer assignment, candidate assignment, date/time range, timezone, mode, meeting link, location, instructions, internal notes, and interview status fields.
- Added interviewer/candidate overlap checks before creating or rescheduling an interview.
- Added reschedule history storage.
- Added in-app notifications and SMTP email attempts for interview scheduling, schedule changes, status changes, and cancellation.
- Added interview status updates and assessment draft/submission endpoints.
- Added immutable question snapshots to scheduled interviews so future question-bank edits do not rewrite the question set already assigned to an interview.
- Added candidate question selection when an administrator or mentor schedules an interview.
- Added an admin question-bank screen for custom categories, questions, question types, classification fields, marks, and configurable evaluation points.

### Calendar

- Added an authenticated calendar API for interviews and general calendar events.
- Added month, week, and day views with an agenda panel.
- Added event creation for admins and mentors.
- Added interview scheduling and interview detail/assessment views.
- Added timezone storage and timezone-aware date/time conversion for scheduling.
- Added candidate/interviewer visibility rules and cancellation status display.

### PWA foundation

- Added web app manifest and Saandrone application icons derived from the supplied brand mark.
- Added a service worker and offline fallback page.
- Service worker caching deliberately skips `/api/`, `/media/`, document routes, and private uploads; it caches the app shell and static resources only.

### Security and configuration changes

- Removed the hardcoded administrator credentials from the seed script; initial account creation now requires environment variables.
- Added process-local rate limiting to login and registration endpoints.
- Added a trusted-origin CORS allowlist using `CLIENT_URL`.
- Changed global API error responses to avoid returning raw server errors to clients.
- Removed the insecure fallback encryption key for SMTP secrets; `JWT_SECRET` must be configured with at least 32 characters before SMTP secrets can be encrypted/decrypted.
- Added `.env.example` files without real credentials.

## New API routes

Base path: `/api/interviews`

- `GET /interviewers` — admin and mentor interviewer directory.
- `POST /interviewers` — admin creates interviewer account.
- `PATCH /interviewers/:id` — admin updates interviewer profile/active state.
- `GET /categories`, `POST /categories`, `PATCH /categories/:id` — question categories.
- `GET /questions`, `POST /questions`, `PATCH /questions/:id` — question bank.
- `GET /`, `POST /` — scoped interview list and schedule creation.
- `GET /:id`, `PATCH /:id` — scoped interview detail and admin/mentor schedule change.
- `PATCH /:id/status` — authorized interview status change.
- `PUT /:id/assessment` — assigned interviewer/admin assessment draft and submission.

Base path: `/api/calendar`

- `GET /` — role-scoped events and interviews for a date range.
- `POST /events` — admin/mentor creates an event.
- `PATCH /events/:id` — admin or event-owning mentor updates/cancels an event.

## Data compatibility

- Existing collections and user role values are retained.
- New Mongoose models/collections are introduced for interviews, question categories, questions, and calendar events.
- No production database was connected or modified during this work.
- No destructive database migration was run.

## Not included / still required before production

The uploaded master specification is much broader than the implemented increment. The following are **not complete** and must not be treated as delivered:

- Super Admin and granular configurable permission management.
- Secure interviewer activation/password-setup links and account recovery workflow.
- OTP/email verification for registration.
- Durable queue-backed 24-hour and 1-hour reminders, retries, and obsolete reminder cancellation.
- Bulk email campaigns, campaign tracking, and unlimited editable email templates.
- Full interviewer management/editing/history dashboard and availability configuration.
- Bulk interview scheduling and a complete reschedule editor in the UI (the backend update endpoint and history storage exist).
- Full assessment approval workflow, role-configurable rating scales, report PDF/export, and approved candidate skill publication.
- Interview analytics and PDF/Excel/CSV exports.
- Complete mentor skill-development plans, learning assignments, and improvement history.
- Full document-category administration, multi-version document history, and cloud object-storage adapter.
- Public QR verification token lifecycle and QR revocation workflows beyond the existing public-profile features.
- Admin maintenance-mode controls and fully integrated branded 403/404/500/502/503 pages.
- A complete PWA install/update UX and offline synchronization (the PWA foundation is present; private data intentionally stays online-only).
- Full OWASP verification, penetration testing, load testing, and end-to-end browser tests.

## Deployment note

The ZIP intentionally excludes `.env`, `node_modules`, private uploads, generated user media, and stale frontend build output. Install dependencies, create real environment files from the examples, build the frontend, configure SMTP, and deploy against a staging database before production. Keep the live database and existing private file storage in place; this source ZIP does not include or migrate those user records/files.
