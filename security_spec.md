# EL AFAK CONSTRUCTION Firestore Security Specification

## 1. Data Invariants
1. A `/users/{userId}` document can only exist for a verified authenticated user (`request.auth != null && request.auth.token.email_verified == true`) where `userId == request.auth.uid`.
2. Every `/users/{userId}` document must contain strictly the allowed schema keys (`uid`, `displayName`, `email`, `projectType`, `createdAt`, `updatedAt`, and optional `city`).
3. `uid`, `email`, and `createdAt` are immutable after creation; `createdAt` and `updatedAt` must equal `request.time`.
4. `list` queries on `/users` are completely denied to protect user PII.

## 2. Dirty Dozen Adversarial Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read of `/users/user123`.
2. Authenticated user A reading `/users/userB` (cross-user PII read).
3. Authenticated user attempting `list` on `/users`.
4. Unverified email (`email_verified: false`) attempting `create` on `/users/{uid}`.
5. Identity spoofing: `create` on `/users/otherUid` with `uid: "otherUid"`.
6. Email spoofing: `create` with `email` different from `request.auth.token.email`.
7. Shadow field injection: `create` or `update` including `{ "isAdmin": true }`.
8. Missing required field: `create` omitting `projectType`.
9. Invalid enum value: `projectType: "Skyscraper"`.
10. Resource poisoning: `displayName` or `city` exceeding 100 characters, or invalid `userId` path > 128 chars.
11. Timestamp forgery: `create` or `update` with client-provided past/future timestamp instead of `request.time`.
12. Immutable field mutation: `update` attempting to change `uid`, `email`, or `createdAt`.
