# Security Specification — Sankhya Academy

## 1. Data Invariants
1. **Identity & Privilege Separation**: A student creating `/users/{userId}` can only set `role: "student"` and `hasProAccess: false`. Neither field can be altered by non-admin users during updates.
2. **PII Isolation**: User profiles (`/users/{userId}`), enrollment requests (`/enrollments/{id}`), test attempts (`/testAttempts/{id}`), and callback inquiries (`/inquiries/{id}`) contain personal data or private history. Both `get` and `list` rules strictly enforce `isAdmin() || resource.data.userId == request.auth.uid`.
3. **Paid Content Gating**: Catalog metadata (`/classes`, `/notes`, `/tests`) is publicly readable so students can browse before buying. Protected payloads (`/classLinks`, `/noteContents`, `/testPapers`) are strictly gated so `accessMode == "paid"` requires an authenticated user with `hasProAccess == true` on their `/users/{uid}` document or `isAdmin()`.
4. **Immutable Test Attempts**: Once a student submits a `/testAttempts/{attemptId}` with `status: "completed"`, it cannot be updated or deleted by the student.
5. **Enrollment State Machine**: Enrollment requests must start with `status: "pending"`. Only an admin can transition `status` to `"approved"` or `"rejected"`.
6. **Temporal Integrity**: All `createdAt` and `updatedAt` fields must equal `request.time` on write and `createdAt` is immutable on update.
7. **Admin Bootstrapping**: Teacher/Admin privileges are derived exclusively from either the `/admins/{uid}` document or the verified Google email `rjain7890@gmail.com` (`email_verified == true`).

## 2. The "Dirty Dozen" Attack Payloads
1. **Role Self-Escalation on Signup**: `POST /users/u1` with `{ role: "admin", hasProAccess: true }` -> `PERMISSION_DENIED`.
2. **Pro Flag Self-Grant on Update**: `PATCH /users/u1` with `{ hasProAccess: true }` by student -> `PERMISSION_DENIED`.
3. **Cross-User PII Read**: Student `u1` calls `GET /users/u2` or `LIST /users` -> `PERMISSION_DENIED`.
4. **Unverified Admin Email Spoof**: Request with `email: "rjain7890@gmail.com"` and `email_verified: false` attempts `POST /classes/c1` -> `PERMISSION_DENIED`.
5. **Free-Rider Paid Note Read**: Student without `hasProAccess` calls `GET /noteContents/paid_note_1` -> `PERMISSION_DENIED`.
6. **Free-Rider Paid Test Paper Read**: Unauthenticated or non-Pro user calls `GET /testPapers/paid_test_1` -> `PERMISSION_DENIED`.
7. **Shadow Field Injection**: `POST /enrollments/e1` including extra field `{ isPaidVerified: true }` -> `PERMISSION_DENIED`.
8. **Enrollment Self-Approval**: Student `u1` calls `POST /enrollments/e1` with `{ status: "approved" }` -> `PERMISSION_DENIED`.
9. **Test Attempt Tampering**: Student `u1` calls `PATCH /testAttempts/a1` changing `score` to `100` -> `PERMISSION_DENIED`.
10. **Spoofed Attempt Owner**: Student `u1` calls `POST /testAttempts/a2` with `{ userId: "u2" }` -> `PERMISSION_DENIED`.
11. **Oversized ID Poisoning**: Request to `/classes/<200-char string with spaces>` -> `PERMISSION_DENIED`.
12. **Client Timestamp Forgery**: `POST /inquiries/i1` with client-supplied past `createdAt` (`!= request.time`) -> `PERMISSION_DENIED`.
