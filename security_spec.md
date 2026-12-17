# Security Specification — Acá estoy (v0.0.1)

## 1. Data Invariants
- Every document in `/users/{userId}` must have `uid == userId`, matching `^[a-zA-Z0-9_\-]+$` and length <= 128.
- Normal authenticated users can only create their own `/users/{uid}` document with `plan == "free"` and `status == "active"`.
- Normal authenticated users can only read their own `/users/{uid}` document (`isOwner(userId)`).
- Normal authenticated users can only update `displayName`, `email` (matching their verified token email), and `updatedAt` (`request.time`). They cannot elevate `plan` to `"plus"`, change `status`, or mutate `uid` / `createdAt`.
- Only the bootstrapped verified administrator (`request.auth.token.email == 'lareja@gmail.com' && request.auth.token.email_verified == true`) can list `/users`, read any user document, update any user's `plan` or `status`, or delete user documents.
- No shadow fields (`isAdmin`, `role`, etc.) are allowed on `/users/{userId}` (`keys().hasOnly(...)`).

## 2. Dirty Dozen Payloads (Must Return PERMISSION_DENIED)
1. Unauthenticated `get` on `/users/u1`.
2. Unauthenticated `list` on `/users`.
3. Authenticated non-admin `list` on `/users`.
4. Authenticated non-admin `get` on another user's `/users/u2` (PII leak test).
5. Authenticated user creating `/users/u1` with `plan: "plus"` (privilege escalation).
6. Authenticated user creating `/users/u1` with `status: "suspended"` or `uid: "u2"` (identity spoofing).
7. Authenticated user creating `/users/u1` with extra shadow field `{ isAdmin: true }` (shadow field test).
8. Authenticated user updating own `/users/u1` to `plan: "plus"` (self-upgrade attack).
9. Authenticated user updating own `/users/u1` with client-forged `updatedAt` instead of `request.time`.
10. Unverified email claim (`email: "lareja@gmail.com"`, `email_verified: false`) attempting `list` or `update` (email spoofing test).
11. Authenticated non-admin attempting `delete` on `/users/u1` or `/users/u2`.
12. Oversized `displayName` (> 100 chars) or oversized path ID (> 128 chars) (resource poisoning test).
