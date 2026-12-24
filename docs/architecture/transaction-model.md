# Transaction model

- A transaction is a header (type, time, platform, counterparty, reference, notes)
  plus legs (asset movements in or out) plus fees (separate rows).
- Fiat is an asset. Buys, sales and P2P trades are fiat and crypto legs.
- Leg rules per type are enforced in `App\Domain\Transactions\LegRules`.
- Amounts: decimal strings in JSON, bcmath in PHP (`App\Support\Decimal`),
  NUMERIC(38,18) in PostgreSQL. Input beyond an asset's `decimals` is rejected,
  never rounded.
- Edits replace legs and fees atomically and write an audit event holding
  before and after snapshots. DELETE archives. Archived records are read-only.
- `audit_events` is append-only (model guard plus a PostgreSQL trigger).
- Times are stored in UTC; naive input is read in the user's profile timezone.
- `Idempotency-Key` makes POST /transactions retry-safe.
- Internal transfers move the same quantity out and in; network fees are
  separate fee rows. Cost-basis treatment arrives with Phase 5.