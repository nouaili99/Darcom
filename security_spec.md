# DARCOM Visitor Analytics Security Spec (Phase 0)

## 1. Data Invariants
- `platform_visits` MUST NEVER store PII (`email`, `phone`, `name`, `ip`, `address`).
- Every `platform_visits/{visitId}` document MUST have a valid `[a-zA-Z0-9_-]+` ID (`<= 128` chars), exact allowlisted keys (`hasAll` + `hasOnly`), bounded enum values for `source`, `page`, `deviceType`, `language`, a strict `YYYY-MM-DD` `dateKey`, and server-enforced `createdAt == request.time`.
- Only verified admins (`nouailikamel99@gmail.com` with `email_verified == true`, or `/admins/{uid}`) may `get`, `list`, `update`, or `delete` `platform_visits`.
- Guests cannot overwrite or delete existing visits, nor read other visitors' records.

## 2. Adversarial "Dirty Dozen" Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated List Attempt**: Guest tries `getDocs(collection(db, 'platform_visits'))` -> DENIED (`!isAdmin()`).
2. **Non-Admin Signed-In Read**: Random Google user tries `getDoc(doc(db, 'platform_visits', 'v1'))` -> DENIED (`!isAdmin()`).
3. **Unverified Admin Email Spoof**: User with `email == 'nouailikamel99@gmail.com'` and `email_verified == false` tries to list `platform_visits` -> DENIED.
4. **Shadow/Ghost Field Injection**: Guest sends `{ ..., isAdmin: true }` on create -> DENIED (`hasOnly(...)` fails).
5. **PII Injection**: Guest sends `{ ..., phone: '+216...', email: 'x@y.com' }` -> DENIED (`hasOnly(...)` fails).
6. **Client-Spoofed Timestamp**: Guest sends `createdAt: new Date('2020-01-01')` instead of `serverTimestamp()` -> DENIED (`createdAt == request.time` fails).
7. **Oversized ID Poisoning**: Guest writes to `/platform_visits/` with 500-char ID or slashes/dots -> DENIED (`isValidId(visitId)` fails).
8. **Oversized `visitorId` String**: Guest sends 5KB `visitorId` -> DENIED (`visitorId.size() <= 64` fails).
9. **Invalid Enum Injection (`source`)**: Guest sends `source: 'xss<script>'` -> DENIED (`source in [...]` fails).
10. **Invalid `dateKey` Format**: Guest sends `dateKey: 'not-a-date'` -> DENIED (`matches('^[0-9]{4}-[0-9]{2}-[0-9]{2}$')` fails).
11. **Guest Overwrite / Update Attempt**: Guest attempts `updateDoc` on an existing visit -> DENIED (`!isAdmin()`).
12. **Self-Assigned Admin Escalation**: Non-admin authenticated user creates `/admins/{theirUid}` -> DENIED (`!isAdmin()`).
