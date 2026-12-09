# DARCOM Security Spec (Analytics + Admin Directory & Public Provider Catalog)

## 1. Data Invariants
- `platform_visits` MUST NEVER store PII (`email`, `phone`, `name`, `ip`, `address`).
- `admin_providers` and `admin_customers` contain PII (`phone`, `name`, `notes`) and MUST ONLY be readable (`get`, `list`) and writable (`create`, `update`, `delete`) by the verified sole administrator (`nouailikamel99@gmail.com` with `email_verified == true`).
- `public_providers` follows the Split Collection strategy: stores strictly non-PII showcase metadata (`name`, `governorate`, `categoryId`, `track`, `isVerified`, `isAvailableNow`, `bioAr`, `bioFr`, `createdAt`) and NEVER stores `phone`, `email`, `password`, or `address`. Writes are strictly `isAdmin()`.
- Every document ID MUST satisfy `^[a-zA-Z0-9_-]{4,64}$`.
- All `create` operations enforce `createdAt == request.time`, exact `hasAll` + `hasOnly` key allowlists, bounded string lengths, and enum checks; all `update` operations enforce `createdAt == existing().createdAt` and `affectedKeys().hasOnly(...)`.

## 2. Adversarial Payloads (All Must Return PERMISSION_DENIED)
1. Unauthenticated `list` on `platform_visits`, `admin_providers`, or `admin_customers` -> DENIED (`!isAdmin()`).
2. Non-admin signed-in Google user tries `get` or `list` on `admin_providers` or `admin_customers` -> DENIED (`!isAdmin()`).
3. Unverified email spoof (`email == 'nouailikamel99@gmail.com'`, `email_verified == false`) -> DENIED.
4. Guest tries to `create` or `update` `public_providers` -> DENIED (`!isAdmin()`).
5. Admin or attacker tries to inject PII (`phone`, `email`, `password`) into `public_providers` -> DENIED (`hasOnly(...)` fails).
6. Attacker injects shadow field (`isAdmin: true`) into `admin_providers`, `admin_customers`, or `platform_visits` -> DENIED (`hasOnly(...)` fails).
7. Client sends forged `createdAt` timestamp instead of `serverTimestamp()` -> DENIED (`createdAt == request.time` fails).
8. Path ID poisoning (`/admin_providers/../../evil` or 500-char ID) -> DENIED (`isValidId` fails).
9. Oversized string (>80 char `name`, >300 char `notes`) -> DENIED (`.size() <= ...` fails).
10. Invalid `governorate` or `categoryId` enum injection -> DENIED (`in [...]` fails).
11. Mutating `createdAt` or `id` on `update` -> DENIED (`incoming().id == existing().id && incoming().createdAt == existing().createdAt` fails).
12. Self-assigned admin escalation into `/admins/{uid}` -> DENIED (`!isAdmin()`).
