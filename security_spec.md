# Security Specification (KARTIK SIR)

## 1. Data Invariants
1. **Single Admin Exclusivity**: Only the bootstrapped verified admin (`kartiktheghost27@gmail.com`, `email_verified == true`) or a UID registered in `/admins/{uid}` may create, update, or delete `/courses`, `/contents`, or `/announcements`, or list `/users`.
2. **No Self-Assigned Roles**: A standard student registering at `/users/{uid}` MUST set `role: "student"` and cannot escalate `role` to `"admin"` on create or update.
3. **PII Isolation**: User emails and profiles in `/users/{uid}` are readable only by the owner (`uid == request.auth.uid`) or an admin.
4. **No Draft Leaks**: Signed-in students can only read/list documents in `/courses`, `/contents`, and `/announcements` where `resource.data.published == true`.
5. **Relational Integrity**: Every `/contents/{contentId}` document created must reference an existing parent `/courses/{courseId}`. Every `/users/{uid}/progress/{contentId}` document created must reference an existing `/contents/{contentId}`.
6. **Temporal Integrity & Immutability**: `createdAt`, `createdBy`, `uid`, and `id` cannot be spoofed or modified after creation. Server timestamp (`request.time`) is strictly required for `createdAt`, `updatedAt`, and `lastLoginAt`.
7. **Volumetric & Key Hardening**: All document IDs match `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), all strings enforce explicit `.size()` ceilings, URLs enforce `http://` or `https://` when non-empty, `quizQuestions` is capped at `<= 10`, and shadow/ghost fields are blocked via `hasOnly()`.

## 2. Dirty Dozen Attack Payloads (All MUST return `PERMISSION_DENIED`)
1. **Self-Assigned Admin on Signup**: Student writes `/users/stu1` with `{ role: "admin" }`.
2. **Privilege Escalation Update**: Student updates `/users/stu1` changing `role` from `"student"` to `"admin"`.
3. **Email Spoofing**: Caller with `email: "kartiktheghost27@gmail.com"` and `email_verified: false` writes `/contents/c1`.
4. **Student Content Upload**: Student attempts to create `/contents/c1` directly.
5. **Student Draft Read / List**: Student attempts to `get` or `list` `/contents` with `published: false`.
6. **Shadow Ghost Field**: Admin creates `/courses/k1` containing an unexpected extra field `isFeaturedHack: true`.
7. **Cross-User PII Scraping**: Student attempts `get /users/otherUser` or `list /users`.
8. **Orphan Content Creation**: Admin creates `/contents/c2` with `courseId: "nonexistent-course"`.
9. **XSS / `javascript:` URL Injection**: Admin creates `/contents/c3` with `resourceUrl: "javascript:alert(1)"`.
10. **Oversized / Poisoned ID**: Caller creates `/courses/` with a 300-character ID or invalid characters `bad/id!`.
11. **Unbounded Quiz Array**: Admin creates `/contents/c4` with `quizQuestions` length `> 10`.
12. **Timestamp Spoofing / Immutable Field Tamper**: Update changes `createdAt` or sends a client-fabricated past timestamp for `updatedAt`.
