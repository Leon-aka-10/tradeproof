# Evidence and reconciliation

- One payment record per P2P transaction (p2p_purchase, p2p_sale), single fiat
  currency. Amounts are decimal strings; the variance is reported minus
  expected, calculated with bcmath.
- State machine lives in `App\Enums\PaymentState`. Transitions are validated
  and every one writes an audit event with from, to and an after snapshot.
  Closed is final. Confirmed and closed payments are locked.
- Confirming needs a reported amount; a non-zero difference needs a note.
- Provenance is fixed: amounts user_entered, evidence user_uploaded, variance
  calculated, state user_stated. `independently_verified` is always false until
  a trusted integration exists.
- Evidence: JPEG, PNG, WebP, PDF; 10 MB; 20 per transaction. The type is
  detected from the content. Files live on the private `evidence` disk under
  random names; paths are never exposed; downloads stream through an
  authenticated endpoint with nosniff and no caching.
- Deleting evidence removes the file and row; the audit event keeps name, size
  and SHA-256. Locked once the payment is confirmed or closed, or the
  transaction is archived.
- Timeline: payment and evidence events carry the transaction id as
  `context_id`.