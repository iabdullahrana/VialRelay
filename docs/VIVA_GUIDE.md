# VialRelay — CS-301L Live Viva Demonstration Script

Use this 5-minute sequence to hit **every single rubric checkpoint** from Section 9 of the CS-301L project requirements:

## 1. Login with Both Roles (1 min)

1. Open `/` to show the live public impact telemetry fetched from `GET /api/v1/public/impact` (zero PII).
2. Click **Pharmacist Sign In** → click **Mayo (Lahore)** quick demo chip → sign in as `PHARMACIST`.
3. Show the scoped dashboard, hospital facility badge, and note that Admin navigation links are hidden AND blocked server-side (`403`).
4. Sign out (point out `/auth/logout` revokes the refresh token hash server-side in PostgreSQL).
5. Sign in as **Network Admin** (`admin@vialrelay.org`) to show cross-hospital scope and the **Regulatory Admin** section.

## 2. Full CRUD Flow (1 min)

1. Navigate to `/inventory` → filter by `≤ 14d Critical`, show `ExpiryRibbon` bars and debounced search.
2. Click **Log Biologic Batch** → submit negative units first to trigger inline Zod + server validation → fix & create a valid batch.
3. Show the **Swiss Pharmaceutical Vial Label Card** (`/inventory/:id`) with generated lot barcode.
4. Click **Edit Lot** → update stock count (creates `BATCH_UPDATED` audit entry with `before`/`after` diff!).
5. Try creating a duplicate lot number at the same hospital to show field-level `409 Conflict` mapping.

## 3. Protected Endpoint & Tenant Isolation (1 min)

1. Show in Postman (or DevTools):
   - Request `05`: Missing token on `/auth/me` → `401`
   - Request `12`: Services pharmacist editing Mayo's batch → `403 Forbidden`
   - Request `13`: Pharmacist calling `/audit-logs` → `403 Forbidden`

## 4. Multi-Entity Workflow & Pessimistic Locking (1.5 min)

1. Open `/network` (or press `Ctrl+K` → Emergency network search).
2. Search `Polyvalent Snake Antivenom` → show the offline grayscale topology map and Haversine-ranked lenders (`distanceKm` → soonest expiry).
3. Submit a one-tap emergency loan → opens the **Perforated IOU Ticket** (`/loans/:id`).
4. Walk through `Accept` → `Dispatch` → `Receive` → attempt settling with an older expiry (blocked!) → settle with a fresher expiry lot → show the **stub tear away + green `SETTLED` stamp**.

## 5. Audit Trail & CI Evidence (30 sec)

1. As Admin, open `/admin/audit` → filter by `LOAN_SETTLED` → expand row to show sanitized JSON metadata.
2. Show the **GitHub Actions CI** green badge proving migrations, revert, double-seed idempotency, 37 unit tests, PostgreSQL E2E concurrency race test, and **24-request live Newman Postman run**.
