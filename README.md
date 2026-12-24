# VialRelay

> **Inter-Hospital Emergency Biologic Borrowing & IOU Clearinghouse**  
> CS-301L Full-Stack Semester Project · React (Vite) · NestJS · PostgreSQL + TypeORM · GitHub Actions · Postman/Newman

VialRelay replaces paper binders and frantic WhatsApp threads used by hospital ER pharmacies to borrow near-expiry, high-cost emergency biologics (snakebite antivenom, rabies immunoglobulin, botulinum antitoxin) with a lot-tracked unit-loan clearinghouse and tamper-evident chain-of-custody audit ledger.

---

## Requirement Coverage Summary (All 12 Modules Complete)

| CS-301L Requirement         | Minimum        | VialRelay Delivery                                                                                                                                                                                                |
| :-------------------------- | :------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Frontend screens / routes   | ≥ 5            | **13 live routes** (`/`, `/login`, `/dashboard`, `/network`, `/inventory`, `/inventory/new`, `/inventory/:id`, `/inventory/:id/edit`, `/loans`, `/loans/:id`, `/admin/audit`, `/admin/hospitals`, `/admin/users`) |
| React features              | Hook + Context | **4 custom hooks** (`useApi`, `useDebounce`, `usePaginatedQuery`, `useExpiryCountdown`), **3 contexts** (`AuthContext`, `ThemeContext`, `ToastContext`), RHF + Zod forms                                          |
| NestJS business modules     | ≥ 3            | **6+ modules** (`Auth`, `Hospitals`, `Users`, `Drugs`, `Batches`, `Loans`, `Audit`, `Dashboard`)                                                                                                                  |
| REST API endpoints          | ≥ 8            | **30+ endpoints** with consistent error contract & TypeORM error translation                                                                                                                                      |
| Related PostgreSQL entities | ≥ 4            | **7 entities** with `UNIQUE`, `CHECK`, `FK`, and composite indexes ([docs/ERD.md](./docs/ERD.md))                                                                                                                 |
| Full CRUD entities          | ≥ 2            | **3+ entities** (Hospitals, BiologicBatches, Drugs, Users)                                                                                                                                                        |
| Multi-entity workflow       | ≥ 1            | Atomic 5-stage emergency loan workflow with **`pessimistic_write` row locking**                                                                                                                                   |
| Roles & security            | ≥ 2 roles      | `NETWORK_ADMIN` & `PHARMACIST` enforced by global `JwtAuthGuard`, `RolesGuard`, `HospitalScopeGuard`, `bcrypt` cost 12, `HttpOnly` refresh rotation, login throttling                                             |
| Activity audit trail        | 1 workflow     | Transactional append-only `AuditLog` for **both** loan lifecycle & batch C/U/D with recursive secret sanitizer                                                                                                    |
| Automated API tests         | ≥ 10           | **24-request Postman collection** executed via **Newman in GitHub Actions CI** + **37 unit tests** + **live Postgres E2E concurrency race test**                                                                  |

---

## Architecture

```text
[ React 19 + Vite ("Apothecary Ledger") ]
   ├── AuthContext (in-memory JWT + HttpOnly refresh single-flight interceptor)
   ├── ThemeContext (Day Shift / Night Shift)
   └── Command Palette (Ctrl+K) · Perforated IOU Ticket · Grayscale Topology Map
            │ HTTPS / REST (/api/v1)
            ▼
[ NestJS 12 API Server ]
   ├── Global: JwtAuthGuard → RolesGuard → ValidationPipe → HttpExceptionFilter
   ├── Modules: Auth · Hospitals · Users · Drugs · Batches · Loans · Audit · Dashboard
   └── Transactional AuditWriterService + Pessimistic Row Locking
            │ TypeORM 1.1 (synchronize: false, migrations only)
            ▼
[ PostgreSQL 16+ ]  (7 tables, strict CHECK/UNIQUE/FK constraints)
```

---

## Quick Start (< 5 Minutes)

### 1. Install Dependencies

```bash
npm run install:all
```

### 2. Configure Environment Variables

```powershell
Copy-Item .env.example .env
Copy-Item server/.env.example server/.env
Copy-Item client/.env.example client/.env
```

> Adjust `DATABASE_URL` in `server/.env` to port `5433` (Docker Compose) or `5432` (native local PostgreSQL).

### 3. Start Database, Run Migrations & Seed

```bash
npm run db:up          # Start PostgreSQL 16 + pgAdmin (optional if using native Postgres)
npm run migration:run  # Apply versioned TypeORM migrations
npm run seed           # Idempotent seed: 6 hospitals, 8 drugs, 40 batches, 12 loans, 7 users
```

### 4. Launch Both Apps

```bash
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:4000/api/v1/health`

---

## Demo Accounts (Seeded)

| Role            | Hospital                               | Email                             | Password          |
| :-------------- | :------------------------------------- | :-------------------------------- | :---------------- |
| `NETWORK_ADMIN` | Regional Health Authority (All)        | `admin@vialrelay.org`             | `VialRelay@2026!` |
| `PHARMACIST`    | Mayo Teaching Hospital, Lahore         | `pharma.mayo@vialrelay.org`       | `VialRelay@2026!` |
| `PHARMACIST`    | Services Institute Medical Ctr, Lahore | `pharma.services@vialrelay.org`   | `VialRelay@2026!` |
| `PHARMACIST`    | PIMS Tertiary Care Center, Islamabad   | `pharma.pims@vialrelay.org`       | `VialRelay@2026!` |
| `PHARMACIST`    | Holy Family Hospital, Rawalpindi       | `pharma.holyfamily@vialrelay.org` | `VialRelay@2026!` |
| `PHARMACIST`    | Allied Teaching Hospital, Faisalabad   | `pharma.allied@vialrelay.org`     | `VialRelay@2026!` |
| `PHARMACIST`    | Nishtar Medical Hospital, Multan       | `pharma.nishtar@vialrelay.org`    | `VialRelay@2026!` |

---

## Verification & Testing

```bash
npm run lint        # Oxlint type-aware (server) + ESLint (client)
npm test            # 37 Vitest unit tests (12 suites)
npm run build       # NestJS + Vite production builds

# Run the 24-request Postman collection via Newman (with API running)
npx newman run postman/VialRelay.postman_collection.json -e postman/VialRelay.local.postman_environment.json
```

---

## Live Production Deployment (Zero Cost)

- **Frontend (Vercel):** [https://vialrelay.vercel.app](https://vialrelay.vercel.app)
- **Backend API (Vercel Serverless):** [https://vialrelay-api.vercel.app/api/v1/health](https://vialrelay-api.vercel.app/api/v1/health)
- **Database (Supabase PostgreSQL 17, `ap-south-1`):** Migrated & seeded (`6` hospitals, `7` users, `8` biologics, `43` batches, `12` loans, `3` settlements, `38` audit logs)

---

## Deployment Blueprints

- **Frontend (Vercel):** import `client/` (`client/vercel.json` handles SPA routing) and set `VITE_API_BASE_URL`.
- **Backend (Render):** connect repo using `render.yaml` and attach a managed **Neon PostgreSQL** `DATABASE_URL` plus `CLIENT_ORIGIN`.

---

## Documentation Index

- [docs/ERD.md](./docs/ERD.md) — 7-entity Mermaid ERD, constraints dictionary & seed data
- [docs/ENGINEERING_STANDARDS.md](./docs/ENGINEERING_STANDARDS.md) — Git flow, Conventional Commits & Agile board
- [docs/VIVA_GUIDE.md](./docs/VIVA_GUIDE.md) — 5-minute CS-301L live demonstration script
- [docs/PROJECT_REPORT_OUTLINE.md](./docs/PROJECT_REPORT_OUTLINE.md) — 5–8 page submission report outline
- [postman/VialRelay.postman_collection.json](./postman/VialRelay.postman_collection.json) — 24 automated API requests
