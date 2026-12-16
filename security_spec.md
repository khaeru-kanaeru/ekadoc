# Security Specification — Kinenta Document Management System

## 1. Data Invariants
1. A document record cannot be created with `creatorUid != request.auth.uid` or with a forged timestamp (`createdAt != request.time`).
2. Submitting a document (`status == 'pending'`) requires a valid `approverUid` that exists in `/users_public/{approverUid}`.
3. PII (`email`) is strictly isolated in `/users_private/{userId}` and never exposed via `users_public` or `documents`.
4. Only the document's `creatorUid` (when `status in ['draft', 'rejected']`) or designated `approverUid` (when `status == 'pending'`) can transition document state.
5. Terminal state locking: once `status == 'approved'`, neither creator nor approver can alter the document (only `isAdmin()` override).
6. Subcollection `/documents/{docId}/attachments/{attachmentId}` enforces the Master Gate on `/documents/{docId}`.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read of `/documents` or `/users_public`.
2. Unverified email write (`email_verified == false`) to `/users_public/{uid}`.
3. Reading `/users_private/{otherUid}` as a non-owner non-admin user.
4. Creating `/users_public/{uid}` with `jobRole: "admin"` or ghost field `isAdmin: true`.
5. Creating `/documents/{docId}` with `creatorUid` set to another user's UID.
6. Creating `/documents/{docId}` with `status: "approved"` directly by the creator.
7. Submitting `/documents/{docId}` (`status: "pending"`) with a non-existent `approverUid`.
8. Oversized document ID (`1500` chars) or invalid characters in `{docId}`.
9. Non-approver attempting to approve or reject a `pending` document.
10. Creator modifying `approverSignature` or `decidedAt` while updating a draft.
11. Modifying a document that has already reached terminal state `status: "approved"`.
12. Querying `/documents` without scoping to `creatorUid` or `approverUid`.
