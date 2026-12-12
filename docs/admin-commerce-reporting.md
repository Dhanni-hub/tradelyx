# Admin customer and payment reporting

## Definitions

- **Registered Users:** every account, including inactive and internal/test accounts.
- **Test Users:** accounts explicitly marked `Internal / test` from Admin → Users.
- **Active Pro Members:** distinct accounts with an unexpired Pro subscription in `ACTIVE` or `COMPLIMENTARY` state. Founder and complimentary access remains included here.
- **Paying Pro Subscribers:** distinct non-test accounts with an unexpired, non-complimentary Pro subscription with a positive purchase price and an associated Paystack payment that is marked successful, server-verified, paid, NGN-denominated, and not test mode.
- **Verified Revenue:** sum of unique Paystack references meeting the same verified-payment checks, excluding test accounts, test-mode transactions, refunds, reversals, non-positive amounts, and records without a subscription.
- **Failed/Pending Payments:** non-test-account, non-test-mode checkout records with `PENDING`, `FAILED`, or `ABANDONED` status. Abandoned checkouts are included in the card total.

Reporting uses the payment fulfillment markers written only after server-side Paystack verification (`SUCCESS`, `webhookProcessed`, and `paidAt`). Paystack references are unique in the database and are deduplicated again when totals are calculated.

## Internal and historical records

Use **Admin → Users → Mark internal** for each founder account after the migration is deployed. This only changes its reporting classification; it does not alter Pro access or payment records. The action is permission-checked and recorded in the audit log.

Paystack test transactions created after deployment are tagged from the server-side secret-key mode. Existing payment rows are left untouched; their new mode field remains unknown, so they are excluded from revenue and labeled **Unclassified** on the payments page. This avoids presenting legacy test transactions as live revenue. Existing users default to non-test until an authorized admin marks them.

## Deployment

Apply the additive migration before deploying code that selects the new fields:

1. Back up the production database using the existing Neon backup process.
2. Run `npm run db:migrate:deploy` against the intended production environment.
3. Deploy the application.
4. From Admin → Users, mark the two founder accounts as internal/test and confirm their Pro access remains active.
5. Check that Verified Revenue and Paying Pro Subscribers remain zero until a real Paystack payment is verified.

Do not backfill unknown payment modes or change payment statuses to make historical reporting match expectations. Investigate each legacy record against Paystack before any separately approved correction.
