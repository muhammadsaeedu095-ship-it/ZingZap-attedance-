# ZingZap Attendance Security Specification

## 1. Data Invariants
1. **Identity Ownership**: Every `users/{userId}` document is strictly private to `request.auth.uid == userId`. Role is fixed to `'teacher'` and cannot be escalated.
2. **Class Ownership**: Every `classes/{classId}` document must have `teacherId == request.auth.uid`.
3. **Section Relational Integrity**: A `sections/{sectionId}` document cannot exist without a valid parent `classes/{classId}` owned by the same `request.auth.uid`.
4. **Student Relational Integrity**: A `students/{studentId}` document must reference an existing `classes/{classId}` owned by `request.auth.uid` (and if `sectionId` is non-empty, an existing `sections/{sectionId}` owned by `request.auth.uid` belonging to that class).
5. **Attendance Record Integrity**: An `attendanceRecords/{recordId}` document must reference an existing `classes/{classId}` and `students/{studentId}` both owned by `request.auth.uid`, with valid ISO `date` (`YYYY-MM-DD`), `month` (`YYYY-MM`), and `status` in `['P', 'A', 'L']`.
6. **Temporal Integrity**: `createdAt` and `updatedAt` must strictly equal `request.time`; `createdAt` and `teacherId` are immutable after creation.
7. **Verified Auth & Query Enforcement**: All writes require `request.auth.token.email_verified == true`. All `list` rules enforce `resource.data.teacherId == request.auth.uid`.

## 2. Adversarial Payloads (Dirty Dozen)
1. **Shadow Field Injection on Profile**: Creating `/users/{uid}` with extra field `isAdmin: true`.
2. **Role Escalation**: Creating `/users/{uid}` with `role: "admin"`.
3. **Cross-User Profile Read**: Reading `/users/otherUid` while signed in as `uid`.
4. **Blanket List Scraping**: Listing `/classes` without `where('teacherId', '==', uid)`.
5. **Identity Spoofing on Class Create**: Creating `/classes/{id}` with `teacherId: "otherUid"`.
6. **Orphaned Section**: Creating `/sections/{id}` referencing a non-existent `classId`.
7. **Cross-Teacher Section Hijack**: Creating `/sections/{id}` referencing another teacher's `classId`.
8. **Invalid ID Poisoning**: Creating `/students/bad$id!!` or a 300-char document ID.
9. **Client Timestamp Forgery**: Creating `/students/{id}` with a client-supplied past `createdAt` instead of `request.time`.
10. **Invalid Attendance Status**: Writing `/attendanceRecords/{id}` with `status: "EXCUSED"` instead of `'P'`, `'A'`, or `'L'`.
11. **Malformed Date String**: Writing `/attendanceRecords/{id}` with `date: "12/17/2026"`.
12. **Immutable Ownership Tampering**: Updating `/classes/{id}` to reassign `teacherId` to another user.
