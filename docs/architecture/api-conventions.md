# API conventions

- Versioned REST under `/api/v1`, JSON only.
- Auth: Sanctum SPA cookie auth. Clients call `GET /sanctum/csrf-cookie`
  first, then send `X-XSRF-TOKEN` with every non-GET request, with credentials.
- Success: `{ "data": ... }`. Validation errors: HTTP 422
  `{ "message": "...", "errors": { "field": ["..."] } }`.
- 401 unauthenticated. 429 rate limited.
- Owned resources are always fetched through the owner
  (`$request->user()->things()->findOrFail($id)`), so another user's record
  returns 404 and its existence is never disclosed. Policies are a second
  check, not the only one. Unguessable IDs are never an authorization control.
- Money and quantities are decimal strings in JSON, bcmath in PHP,
  NUMERIC in PostgreSQL. Never float.
- Every user-owned table has a `user_id` and uses OwnedByUser + a policy
  extending OwnedByUserPolicy.