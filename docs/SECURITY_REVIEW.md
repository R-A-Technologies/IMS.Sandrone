# Security Review — Saandrone Enhanced Review Build

## Improvements included

- Interview and calendar endpoints use authenticated access and role-specific filters.
- Interviewers can access only interviews assigned to their account.
- Interns can access only their own interviews and cannot receive internal notes, assessment reports, question snapshots, or reschedule-history details from the calendar response.
- Mentors retain the existing `supervisor` role and can schedule interviews only for interns assigned to them.
- Interview scheduling checks for overlapping interviewer and candidate appointments.
- Meeting links accept HTTP/HTTPS URLs only.
- Interview assessment responses are checked against the immutable question snapshot; client-supplied maximum marks and question titles are not trusted.
- Several existing endpoints now explicitly reject the newly introduced interviewer role rather than accidentally using broad default queries.
- Login and registration have basic process-local rate limits.
- CORS origins are restricted to the `CLIENT_URL` allowlist.
- API error responses no longer expose raw internal exception messages.
- The initial admin password is no longer hardcoded in source.
- SMTP credential encryption requires a configured 32+ character `JWT_SECRET`; there is no hardcoded fallback key.
- Service worker does not cache API responses, user documents, uploads, or private media.

## Residual risks and limitations

1. The existing application stores JWTs in browser local storage. A future security release should assess moving authentication to secure, HttpOnly, SameSite cookies with CSRF protections.
2. The new rate limiter is in-memory and process-local. It is not a substitute for Redis/API-gateway rate limiting in a multi-instance deployment.
3. Interview overlap detection is a read-before-write check. Under simultaneous requests to multiple app instances, a race condition is still possible. Use a distributed scheduling lock or transactional reservation strategy before high-concurrency production use.
4. SMTP delivery is attempted synchronously after a schedule operation. A durable queue, delivery receipts, idempotency, retry policy, and dead-letter handling are not implemented.
5. Interviewer accounts are created with an administrator-entered initial password. A one-time activation/password-setup link workflow is still required.
6. Registration OTP verification, password reset hardening, email enumeration protections across every route, and session revocation are not fully implemented.
7. Existing user/document/media modules have not received a complete line-by-line penetration test in this task.
8. No real staging database, SMTP provider, cloud storage, or production environment was available for integration testing.
9. The full OWASP Top 10 and infrastructure assessment remains outstanding. No security certification or claim of being vulnerability-free is made.
10. If the deployed system had SMTP secrets encrypted while using a missing/short `JWT_SECRET`, configure a strong secret and re-enter SMTP credentials through System settings if decryption fails.

## Required pre-production checks

- Set a random `JWT_SECRET` of at least 32 characters and rotate it through a planned session/credential migration process.
- Set `CLIENT_URL` to the exact trusted frontend origin(s).
- Configure HTTPS and secure reverse-proxy headers.
- Test interviewer/intern/mentor/admin access boundaries with separate test accounts.
- Run tests against a staging MongoDB database, including concurrent interview scheduling attempts.
- Configure durable email queueing before enabling automated reminder commitments.
- Complete dependency scanning, static analysis, DAST and an authorized penetration test.
