# Security Specification — aqeel creates

## 1. Data Invariants
- Inquiries can be created by public visitors only with `status == 'new'`, `privateNotes == ''`, exact allowlisted keys, valid field types/lengths, and server timestamps (`createdAt == request.time`, `updatedAt == request.time`).
- Inquiries contain PII (`fullName`, `email`, `message`) and are strictly readable, updatable, and deletable only by verified studio administrators (`isAdmin()`).
- Availability presets expose only `isActive == true` records to the public; inactive presets and all mutations require `isAdmin()`.
- Only the singleton `/siteSettings/studio` document is publicly readable (`get` only; `list` disabled). Updates require `isAdmin()` and strict key/URL validation.
- Admin role checks require `request.auth != null && request.auth.token.email_verified == true` when matching the bootstrapped admin email `aqeelahmadgill0@gmail.com`, or existence of `/admins/{request.auth.uid}`.

## 2. The Dirty Dozen Adversarial Payloads
1. Shadow field on inquiry create: `{ ...validInquiry, isAdmin: true }` -> `PERMISSION_DENIED`
2. Pre-archived inquiry create: `{ ...validInquiry, status: 'archived' }` -> `PERMISSION_DENIED`
3. Non-empty private notes on public create: `{ ...validInquiry, privateNotes: 'injected' }` -> `PERMISSION_DENIED`
4. Forged client `createdAt` timestamp on inquiry create -> `PERMISSION_DENIED`
5. Oversized `message` (> 5000 chars) on inquiry create -> `PERMISSION_DENIED`
6. Path ID poisoning (`inquiryId` > 128 chars or containing spaces/slashes) -> `PERMISSION_DENIED`
7. Non-admin reading/listing `/inquiries` -> `PERMISSION_DENIED`
8. Spoofed admin email with `email_verified: false` listing `/inquiries` -> `PERMISSION_DENIED`
9. Non-admin updating `/siteSettings/studio` social links -> `PERMISSION_DENIED`
10. Invalid hex color (`"red"`) in `availabilityPresets.indicatorColor` -> `PERMISSION_DENIED`
11. Public listing inactive `availabilityPresets` without `isActive == true` filter -> `PERMISSION_DENIED`
12. Mutating immutable `createdAt` field during admin inquiry update -> `PERMISSION_DENIED`
