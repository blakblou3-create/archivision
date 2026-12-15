# EL AFAK CONSTRUCTION Firestore Security Specification

## 1. Data Invariants
1. A `/users/{userId}` document can only exist for a verified authenticated user (`request.auth != null && request.auth.token.email_verified == true`) where `userId == request.auth.uid`.
2. Every `/users/{userId}` document must contain strictly the allowed schema keys (`uid`, `displayName`, `email`, `projectType`, `createdAt`, `updatedAt`, and optional `city`).
3. `uid`, `email`, and `createdAt` are immutable after creation; `createdAt` and `updatedAt` must equal `request.time`.
4. `list` queries on `/users` are completely denied to protect user PII.
5. An `/appointments/{appointmentId}` document can only be created with strictly validated client contact details (`firstName`, `lastName`, `email`, `phone`, `projectType`, `status == 'pending'`, `createdAt == request.time`, optional `notes` and optional `uid`).
6. If `uid` is present on `/appointments/{appointmentId}`, the requester must be signed in with a verified email and `uid == request.auth.uid`.
7. Reads (`get` and `list`) on `/appointments/{appointmentId}` are strictly restricted to the verified owner (`resource.data.uid == request.auth.uid`), preventing any unauthenticated or cross-user PII scraping. Updates and deletes are completely denied.

## 2. Dirty Dozen Adversarial Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read of `/users/user123` or `/appointments/appt123`.
2. Authenticated user A reading `/users/userB` or `/appointments/{apptOfB}` (cross-user PII read).
3. Authenticated user attempting `list` on `/users` or unfiltered `list` on `/appointments`.
4. Unverified email (`email_verified: false`) attempting `create` on `/users/{uid}` or `create` on `/appointments/{id}` with `uid`.
5. Identity spoofing: `create` on `/users/otherUid` with `uid: "otherUid"` or `/appointments/{id}` with `uid: "otherUid"`.
6. Email spoofing: `create` on `/users/{uid}` with `email` different from `request.auth.token.email`.
7. Shadow field injection: `create` or `update` including `{ "isAdmin": true }`.
8. Missing required field: `create` on `/users/{uid}` omitting `projectType` or `/appointments/{id}` omitting `phone`.
9. Invalid enum/format value: `projectType: "Skyscraper"`, invalid email format, or invalid phone characters/length.
10. Resource poisoning: `displayName`, `firstName`, `lastName` > maxLength, `notes` > 1000 chars, or invalid document ID > 128 chars.
11. Timestamp forgery: `create` or `update` with client-provided past/future timestamp instead of `request.time`.
12. State shortcutting / tampering: `create` on `/appointments/{id}` with `status: "confirmed"` or any `update`/`delete` on `/appointments/{id}`.
