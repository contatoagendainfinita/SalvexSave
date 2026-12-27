# Security Specification — Salvex Save Firestore Rules

## 1. Data Invariants
1. **Strict Owner Isolation**: Every document under `/users/{userId}`, `/users/{userId}/integrations/{integrationId}`, and `/users/{userId}/history/{entryId}` is readable and writable **only** by the verified user whose `request.auth.uid == userId` and `request.auth.token.email_verified == true`.
2. **No Cross-User Scraping**: `/users` does not permit `list` queries at all. `/users/{userId}/history` `allow list` requires both `isVerifiedOwner(userId)` and `resource.data.ownerId == request.auth.uid`.
3. **Immutable Ownership & Timestamps**: `ownerId` and `createdAt` cannot change after creation. `createdAt == request.time` on `create`, and `updatedAt == request.time` on `update`.
4. **No Shadow Fields**: `create` enforces `hasAll` + `hasOnly`, and `update` enforces `affectedKeys().hasOnly(...)` combined with `isValid[Entity](incoming())`.
5. **Master Gate on Subcollections**: Writes to `integrations` and `history` verify `exists(/databases/$(database)/documents/users/$(userId))` so orphaned subcollection docs cannot exist.
6. **Hardened Path IDs & String Bounds**: Every `userId`, `integrationId`, `entryId` must match `^[a-zA-Z0-9_\-]+$` and be `<= 128` chars. Every string field enforces `.size()` limits matching `firebase-blueprint.json`.

## 2. The "Dirty Dozen" Attack Payloads
1. **Unauthenticated read of `/users/u1`** -> `PERMISSION_DENIED` (`isVerifiedOwner` fails).
2. **Cross-user read of `/users/u1/integrations/keys` by `u2`** -> `PERMISSION_DENIED` (`uid != userId`).
3. **Unverified email write to `/users/u1`** (`email_verified: false`) -> `PERMISSION_DENIED`.
4. **Identity spoofing create** (`/users/u1` with `ownerId: "u2"`) -> `PERMISSION_DENIED`.
5. **Shadow/ghost field injection** (`/users/u1` create with `isAdmin: true`) -> `PERMISSION_DENIED` (`hasOnly` rejects).
6. **Immutable field mutation** (`/users/u1` update changing `ownerId` or `createdAt`) -> `PERMISSION_DENIED`.
7. **Forged timestamp** (`/users/u1` create with client `createdAt: "2020-01-01T00:00:00Z"`) -> `PERMISSION_DENIED` (`!= request.time`).
8. **Value poisoning** (`/users/u1/integrations/keys` update setting `apifyToken` to a 5,000-char string or number) -> `PERMISSION_DENIED` (`isValidUserIntegrations`).
9. **ID poisoning** (`/users/u1/history/bad!id$with*junk`) -> `PERMISSION_DENIED` (`isValidId`).
10. **Invalid integration doc ID** (`/users/u1/integrations/other_doc`) -> `PERMISSION_DENIED` (only `keys` allowed).
11. **List users collection scraping** (`list /users`) -> `PERMISSION_DENIED` (no `allow list`).
12. **Orphaned history write** (`/users/u99/history/abc` when `/users/u99` does not exist) -> `PERMISSION_DENIED` (`exists()` fails).
