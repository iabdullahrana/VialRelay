# VialRelay — Entity Relationship Diagram & Schema Specification (Module M2)

> PostgreSQL 16+ · TypeORM Migrations Only (`synchronize: false`) · 7 Related Entities

---

## 1. Entity Relationship Diagram

```mermaid
erDiagram
    HOSPITALS ||--o{ USERS : "employs"
    HOSPITALS ||--o{ BIOLOGIC_BATCHES : "stocks"
    HOSPITALS ||--o{ EMERGENCY_LOANS : "borrows (borrower_hospital_id)"
    HOSPITALS ||--o{ EMERGENCY_LOANS : "lends (lender_hospital_id)"
    DRUGS ||--o{ BIOLOGIC_BATCHES : "classifies"
    BIOLOGIC_BATCHES ||--o{ EMERGENCY_LOANS : "fulfills (source_batch_id)"
    BIOLOGIC_BATCHES ||--o{ LOAN_SETTLEMENTS : "replenishes (replacement_batch_id)"
    USERS ||--o{ EMERGENCY_LOANS : "requests (requested_by_id)"
    USERS ||--o{ LOAN_SETTLEMENTS : "submits / confirms"
    USERS ||--o{ AUDIT_LOGS : "performs (actor_id)"
    EMERGENCY_LOANS ||--o| LOAN_SETTLEMENTS : "settled_by (1:1)"

    HOSPITALS {
        uuid id PK
        varchar name
        varchar license_no UK
        varchar city
        varchar address
        float8 lat
        float8 lng
        varchar phone
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }

    USERS {
        uuid id PK
        varchar full_name
        varchar email UK
        varchar password_hash
        varchar refresh_token_hash
        enum role "NETWORK_ADMIN | PHARMACIST"
        uuid hospital_id FK "NULL only for NETWORK_ADMIN"
        boolean is_active
        timestamptz last_login_at
        timestamptz created_at
        timestamptz updated_at
    }

    DRUGS {
        uuid id PK
        varchar code UK
        varchar generic_name UK
        enum category "ANTIVENOM | IMMUNOGLOBULIN | ANTITOXIN | OTHER"
        varchar storage_temp
        varchar unit_label
        text description
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }

    BIOLOGIC_BATCHES {
        uuid id PK
        uuid drug_id FK
        uuid hospital_id FK
        varchar lot_number
        date expiry_date
        int units_available "CHECK >= 0"
        int units_reserved "CHECK >= 0"
        varchar storage_bay
        timestamptz created_at
        timestamptz updated_at
    }

    EMERGENCY_LOANS {
        uuid id PK
        varchar ref_code UK
        uuid borrower_hospital_id FK
        uuid lender_hospital_id FK
        uuid source_batch_id FK
        uuid requested_by_id FK
        uuid approved_by_id FK
        int units "CHECK > 0"
        enum status "REQUESTED..SETTLED"
        enum urgency "CRITICAL | HIGH | ROUTINE"
        text clinical_note
        text rejection_reason
        timestamptz due_date
        timestamptz requested_at
        timestamptz accepted_at
        timestamptz dispatched_at
        timestamptz received_at
        timestamptz settled_at
    }

    LOAN_SETTLEMENTS {
        uuid id PK
        uuid loan_id FK_UK "1:1 with EMERGENCY_LOANS"
        uuid replacement_batch_id FK
        varchar replacement_lot
        date replacement_expiry
        int units_returned "CHECK > 0"
        uuid submitted_by_id FK
        uuid received_by_id FK
        text notes
        timestamptz settled_at
        timestamptz created_at
    }

    AUDIT_LOGS {
        uuid id PK
        uuid actor_id FK
        varchar actor_role
        uuid actor_hospital_id
        varchar action
        varchar entity_type
        varchar entity_id
        jsonb metadata
        varchar ip
        timestamptz created_at
    }
```

---

## 2. Database Integrity & Business Rule Constraints

All domain invariants are enforced directly in PostgreSQL so invalid data cannot exist even if bypassed outside the UI:

| Constraint / Index                       | Table              | Rule Enforced                                                                                |
| :--------------------------------------- | :----------------- | :------------------------------------------------------------------------------------------- |
| `UQ_hospitals_license_no`                | `hospitals`        | Prevents duplicate facility regulatory registration numbers                                  |
| `UQ_users_email`                         | `users`            | Unique login email across the network                                                        |
| `CHK_users_role_hospital`                | `users`            | `role = 'NETWORK_ADMIN' OR hospital_id IS NOT NULL` (every pharmacist belongs to a hospital) |
| `UQ_drugs_code`, `UQ_drugs_generic_name` | `drugs`            | Canonical biologic catalog identifiers                                                       |
| `UQ_batches_drug_lot_hospital`           | `biologic_batches` | `UNIQUE (drug_id, lot_number, hospital_id)` prevents duplicate lot rows per hospital         |
| `CHK_batches_non_negative_stock`         | `biologic_batches` | `units_available >= 0 AND units_reserved >= 0` prevents overselling under concurrency        |
| `IDX_batches_drug_expiry`                | `biologic_batches` | Accelerates expiry-first regional network search                                             |
| `UQ_loans_ref_code`                      | `emergency_loans`  | Human-readable IOU ticket code (`VR-2026-00101`)                                             |
| `CHK_loans_distinct_hospitals`           | `emergency_loans`  | `borrower_hospital_id <> lender_hospital_id` prevents self-borrowing                         |
| `CHK_loans_positive_units`               | `emergency_loans`  | `units > 0`                                                                                  |
| `UQ_settlements_loan_id`                 | `loan_settlements` | Enforces 1-to-1 settlement record per emergency loan                                         |
| `CHK_settlements_positive_units`         | `loan_settlements` | `units_returned > 0`                                                                         |
| `IDX_audit_logs_entity`                  | `audit_logs`       | Composite index on `(entity_type, entity_id)` for fast chain-of-custody queries              |
| `IDX_audit_logs_created_at`              | `audit_logs`       | Chronological ledger pagination                                                              |

---

## 3. Seeded Network & Demo Credentials

Running `npm --prefix server run seed` idempotently populates:

- **6 Partner Hospitals** with real geographic coordinates (Lahore, Islamabad, Rawalpindi, Faisalabad, Multan, Karachi) for Haversine distance ranking.
- **8 Emergency Biologics** across `ANTIVENOM`, `IMMUNOGLOBULIN`, `ANTITOXIN`, and `OTHER`.
- **40 Biologic Batches** with expiry dates dynamically distributed from `+7 days` (critical) to `+380 days`.
- **12 Emergency Loans** spanning every lifecycle state (`REQUESTED`, `ACCEPTED`, `IN_TRANSIT`, `OUTSTANDING`, `SETTLED`, `REJECTED`, `CANCELLED`), including `LoanSettlement` and `AuditLog` chain-of-custody records.

| Role            | Hospital                               | Email                             | Demo Password     |
| :-------------- | :------------------------------------- | :-------------------------------- | :---------------- |
| `NETWORK_ADMIN` | Regional Health Authority (All)        | `admin@vialrelay.org`             | `VialRelay@2026!` |
| `PHARMACIST`    | Mayo Teaching Hospital, Lahore         | `pharma.mayo@vialrelay.org`       | `VialRelay@2026!` |
| `PHARMACIST`    | Services Institute Medical Ctr, Lahore | `pharma.services@vialrelay.org`   | `VialRelay@2026!` |
| `PHARMACIST`    | PIMS Tertiary Care Center, Islamabad   | `pharma.pims@vialrelay.org`       | `VialRelay@2026!` |
| `PHARMACIST`    | Holy Family Hospital, Rawalpindi       | `pharma.holyfamily@vialrelay.org` | `VialRelay@2026!` |
| `PHARMACIST`    | Allied Teaching Hospital, Faisalabad   | `pharma.allied@vialrelay.org`     | `VialRelay@2026!` |
| `PHARMACIST`    | Nishtar Medical Hospital, Multan       | `pharma.nishtar@vialrelay.org`    | `VialRelay@2026!` |
