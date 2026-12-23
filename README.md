# Saandrone Internship Management Platform

A MERN internship operations platform with admin-controlled company allocation, mentor supervision, intern progress journals, professional QR profiles, document handling, and seven-day notifications/chat.

## Included modules

- **Roles:** admin, intern, supervisor/mentor, interviewer, and company. Company registration is public but company access remains pending until admin approval.
- **Intern onboarding:** unique application code (`SAI-YYYY-XXXXXXXX`) is created during registration. Uploaded private documents are stored under `server/private_uploads/<applicationCode>/`.
- **Daily / weekly / monthly progress:** interns submit dated progress updates, completed tasks, hours, and blockers. Assigned mentors can add timestamped feedback.
- **Mentor management:** admin can create mentor accounts and assign a mentor to each intern. Mentors can access only their assigned interns' progress and records.
- **Professional identity:** each intern receives a permanent public profile ID and QR code. Public profile access does not require login. Contact details and private documents are excluded. Public mentor reviews appear only after admin approval. Interns control visibility for education, skills, experience, projects, reviews, portfolio and voice intro.
- **Photo and voice introduction:** interns can upload a profile image and short audio introduction. The audio can be played from public QR profile and company-assigned intern list.
- **Company workflow:** companies submit requirements with role, responsibilities, stipend, duration, industry, skills and openings. Admin approves/publishes requirements and approves companies. Admin can filter interns by industry and bulk-assign selected interns to a published requirement. Companies can only view interns assigned to them by admin.
- **Chat and notifications:** bell icon opens a notification panel; mentor chat is available to intern and assigned mentor. Notification and chat records include timestamps and are configured to expire after seven days using MongoDB TTL indexes.
- **Themes:** persistent dark/light theme toggle.

## Local setup

### 1. MongoDB

Use MongoDB Atlas or a local MongoDB instance. Create a database user with least-privilege access.

### 2. Backend

```bash
cd server
cp .env.example .env
```

Set `MONGODB_URI` (or `MONGO_URI`) to a valid `mongodb://` or `mongodb+srv://` connection string, plus `JWT_SECRET` (long random secret), `CLIENT_URL`, and `PUBLIC_API_URL` in `.env`. The backend loads `server/.env` regardless of the directory used to start it and will not listen until MongoDB connects.

```bash
npm install
npm run seed
npm run dev
```

The seed script creates an initial admin only when `INITIAL_ADMIN_EMAIL` and a unique `INITIAL_ADMIN_PASSWORD` (16+ characters) are configured. There is no hardcoded demo password. Create mentor accounts through Admin → Allocation & companies.

### 3. Frontend

```bash
cd client
cp .env.example .env
npm install
npm run dev
```

Set `VITE_API_URL` to the backend API base (for example `https://api.example.com/api`) and `VITE_PUBLIC_PROFILE_URL` to the public frontend route (for example `https://app.example.com/public`).

## Important deployment configuration

- Configure `CLIENT_URL` to the exact trusted frontend origins (comma-separated if multiple). Do not use `*` with credentials in production.
- Set `PUBLIC_API_URL` to the public HTTPS backend origin so profile image/audio links work on public QR profiles.
- Persist `private_uploads/` and `public_media/` on durable storage, or migrate them to private/object storage. Do not expose `private_uploads/` as a static directory.
- Use HTTPS, a strong unique JWT secret, managed MongoDB backups, least-privilege DB credentials, and secrets management.
- Ensure MongoDB TTL indexes are created. TTL deletion is asynchronous; expired messages/notifications can remain briefly until MongoDB's TTL monitor removes them.
- The new login/registration rate limiter is process-local; replace or complement it with Redis/API-gateway rate limiting for multi-instance production. Add broader public-profile/upload throttling, email verification, password reset, MFA for administrators, malware scanning for uploads, audit monitoring, backups, and security testing before public launch.
- Do not put `.env`, private documents, `node_modules`, or uploaded user files in source control or release archives.

## Important behavior and security boundaries

- Interns cannot browse company requirements or apply to them directly in this build. Company assignments are created by admin.
- Companies cannot call the general intern registry or internal comment/review/document endpoints. Company intern access is assignment-scoped.
- Mentor access is assignment-scoped. Admin has program-wide access.
- Public profile fields are explicitly whitelisted. Contact details, resume URLs, uploaded private documents, admin notes and internal comments are not returned by the public profile API.
- A QR code is a public link, not a legal identity credential. Public claims should be based on approved internship records and organisation review.
- The code includes baseline access controls, validation, Helmet, upload size/type checks and private document delivery, but no application can honestly be guaranteed “vulnerability-free”. Complete the deployment hardening checklist and conduct an independent security review before handling real candidate data.

## Existing data

Existing intern records created before this update may not have an application code or public profile. The upload/profile endpoints backfill a unique application code and profile record when the intern next uses those features. Legacy document files in the original root upload directory remain readable; new uploads use the application-code folder.


## Administrator SMTP and user management (added)

Sign in as an administrator and open **System settings** from the left navigation. Configure the SMTP host, port, TLS mode, username, app password, sender name and sender email. Save the settings and use **Send test email** before relying on application email delivery. SMTP credentials are encrypted at rest with AES-256-GCM using a key derived from `JWT_SECRET`; set a long, unique production `JWT_SECRET` before configuring SMTP. If `JWT_SECRET` changes later, re-enter the SMTP password because previously encrypted credentials will no longer decrypt.

Common settings: port 465 usually uses secure TLS; port 587 usually uses STARTTLS (`secure` unchecked). Use an app password or provider-issued SMTP credentials, not your normal mailbox password where app passwords are supported. Your hosting provider must permit outbound SMTP connections.

Administrators can create and activate/deactivate additional administrator and mentor (supervisor) accounts under **System settings**. Mentor accounts can also be created from Allocation & company control. Interviewer accounts are created from the Interviews & calendar workspace. Do not deactivate the only working administrator account.

The server now requires Nodemailer. From the `server` directory run `npm install` (not `npm ci` on the first install after this update), then configure MongoDB and `JWT_SECRET` in `.env` and start the server. SMTP is configured inside the application; no SMTP credentials need to be placed in `.env`.

**Email scope note:** this update provides editable SMTP configuration and a test-email action. The new interview module attempts emails for scheduling, rescheduling, and cancellation when SMTP is configured. Registration verification, welcome/selection templates, durable timed reminders, bulk email campaigns, and queue-backed delivery remain outstanding.

## Interview and calendar module

The application now includes an integrated interview and calendar workspace at **Interviews & calendar**. Existing `supervisor` accounts remain valid and are displayed as mentor accounts; a separate `interviewer` role is supported without replacing the existing authentication system.

### Roles and access

- **Admin:** create interviewer accounts, schedule interviews, manage interviewer accounts, and create workspace events.
- **Mentor (`supervisor` in the stored role field):** schedule interviews only for assigned interns and create events for their assigned interns.
- **Interviewer:** view only assigned interviews, update interview status, and save/submit interview assessments.
- **Intern:** view only their own interview schedule and permitted calendar events.
- **Company:** cannot access the interview/calendar API.

### Scheduling behavior

Interview start/end values are stored as UTC instants. The selected IANA timezone is retained for display. The API rejects invalid date ranges, inactive/non-interviewer accounts, and overlapping interviews for the same interviewer or candidate. Rescheduling retains a history entry and sends in-app notifications; interview scheduling and updates attempt SMTP email delivery when SMTP has been configured in System settings. SMTP failure does not discard a saved interview.

The calendar provides month, week and day views, event details, event creation, interview scheduling, interviewer account creation, an interviewer dashboard, and a question-based assessment workspace. Question category/question APIs are available under `/api/interviews/categories` and `/api/interviews/questions`; assigned question content is copied into interview snapshots so later question edits do not rewrite an existing interview's question set.

### Create the initial administrator

The seed script no longer contains a default administrator password. Configure `INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD` in the server environment before running `npm run seed`. Use a unique password of at least 16 characters and share it only through a secure channel. To reset an existing admin password, update `INITIAL_ADMIN_PASSWORD` and run `npm --prefix server run seed -- --reset-password` from the repository root. This only resets the configured account when it has the admin role. The interviewer account form accepts administrator-created initial passwords of at least 12 characters; a one-time activation/password-setup flow is not yet implemented. Never put real secrets in `.env.example` or a release ZIP.

## Environment files

Copy `server/.env.example` to `server/.env` and `client/.env.example` to `client/.env`, then set production-specific values. The server CORS allowlist reads comma-separated trusted frontend origins from `CLIENT_URL`.

## Current implementation boundaries

The interview/calendar increment includes scheduling, role-scoped calendar reads, interviewer account creation, question-category/question-bank APIs, immutable question snapshots, conflict checks, interview status changes, assessment submission, in-app notifications, and SMTP email attempts for scheduling updates. It does not yet include an email activation/reset-link flow for interviewer onboarding, durable queue-backed 24-hour/1-hour reminders, fully configurable email campaigns, comprehensive interview analytics exports, every requested training/skill workflow, or an independently certified penetration test. Those items must not be treated as implemented merely because they appear in a product specification.

## Progressive web app (PWA)

The frontend includes a web app manifest, Saandrone application icons, an offline fallback, and a service worker. The service worker caches only the application shell and static assets; it explicitly avoids caching API responses, private media, and document routes. Production installation requires HTTPS. The service worker is registered only in production builds.
