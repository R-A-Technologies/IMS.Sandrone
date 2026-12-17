# Saandrone Internship Management Platform

A MERN internship operations platform with admin-controlled company allocation, mentor supervision, intern progress journals, professional QR profiles, document handling, and seven-day notifications/chat.

## Included modules

- **Roles:** admin, intern, supervisor/mentor, and company. Company registration is public but company access remains pending until admin approval.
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

Set `MONGO_URI`, `JWT_SECRET` (long random secret), `CLIENT_URL`, and `PUBLIC_API_URL` in `.env`.

```bash
npm install
npm run seed
npm run dev
```

The seed script creates the initial admin only if it does not already exist:

- Email: `admin@saandrone.local`
- Password: `Admin@12345`

**Change this password immediately and remove or disable demo credentials before deployment.** Create mentor accounts through Admin → Allocation & companies.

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
- Add production rate limiting (especially login, registration, public profile and upload routes), email verification, password reset, MFA for administrators, malware scanning for uploads, audit monitoring, backups, and security testing before public launch.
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

Administrators can create and activate/deactivate additional administrator and mentor (supervisor) accounts under **System settings**. Mentor accounts can also be created from Allocation & company control. Do not deactivate the only working administrator account.

The server now requires Nodemailer. From the `server` directory run `npm install` (not `npm ci` on the first install after this update), then configure MongoDB and `JWT_SECRET` in `.env` and start the server. SMTP is configured inside the application; no SMTP credentials need to be placed in `.env`.

**Email scope note:** this update provides editable SMTP configuration and a test-email action. It does not yet automatically send verification, welcome, reminder, selection, or assignment emails; those event-specific templates and triggers should be implemented after the SMTP connection has been tested.
