# Security Spec

## Data Invariants
1. Users can only create and edit their own profiles. User profile `uid` must match `request.auth.uid`.
2. Businesses can only be edited by their `ownerId`.
3. Bookings can be created by a user and read by both the user (`userId`) and the business owner (`businessId`).

## Dirty Dozen Payloads
1. User creates profile with different `uid`.
2. User updates profile to change `uid`.
3. Malicious user tries to set their rating in business profile directly.
4. User tries to delete another user's business.
5. User provides massive string for `city`.
6. Missing required fields when creating Booking.
7. Modifying `createdAt` during update.
8. Unauthenticated read.
9. Array modification that exceeds maximum length (gallery > 10).
10. Attempting to set `revCount` to a massive negative number. (Covered by strict keys update)
11. PII exposure: reading another user's private data.
12. Creating a business without a valid plan enum.

## Test Runner 
*(In firestore.rules.test.ts)*
