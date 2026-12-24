# CS-301L Project Report Outline (5–8 Pages)

1. **Problem Statement & Motivation (~0.75 page)**
   - Why high-cost emergency biologics expire idle while neighboring ERs face stockouts.
   - Regulatory barrier against wholesale resale → patient-specific emergency unit borrowing.
   - Why paper binders and WhatsApp chats fail under compliance audits.

2. **System Architecture & Technology Stack (~1 page)**
   - React 19 (Vite, React Router v6, RHF + Zod, Context API, 4 custom hooks)
   - NestJS 12 (8 modular domains, global Guards, `ValidationPipe`, `HttpExceptionFilter`)
   - PostgreSQL + TypeORM 1.1 (`synchronize: false`, versioned migrations, pessimistic locking)
   - DevOps: Docker Compose, GitHub Actions CI, Newman/Postman, Vercel + Render + Neon.

3. **Database Schema & Integrity Constraints (~1 page)**
   - Embed Mermaid ERD from `docs/ERD.md`.
   - Explain all 7 entities and PostgreSQL `CHECK` / `UNIQUE` / `FK` invariants.

4. **Core Multi-Entity Workflow & Concurrency Safety (~1 page)**
   - Emergency loan state machine (`REQUESTED → ACCEPTED → IN_TRANSIT → OUTSTANDING → SETTLED`).
   - Pessimistic row lock (`SELECT ... FOR UPDATE`) preventing double-allocation under concurrent accepts.
   - Settlement fresher-expiry validation and atomic counterfoil creation.

5. **Security & Activity Audit Trail (~1 page)**
   - `bcrypt` cost 12 + SHA-256 pre-hash refresh token rotation + `HttpOnly` cookie + login throttling (5/min).
   - `JwtAuthGuard`, `RolesGuard`, `HospitalScopeGuard`, and `assertHospitalAccess`.
   - Transactional append-only `AuditLog` with recursive credential sanitizer; unauthorized requests produce zero success entries.

6. **UI/UX Screenshots — "Apothecary Ledger" (~1.5 pages)**
   - Landing `/` (Day & Night Shift), Split-Screen Login `/login`, Inventory Ledger `/inventory`, Vial Label Card `/inventory/:id`, Network Search `/network`, Perforated IOU Ticket `/loans/:id`, Admin Audit Ledger `/admin/audit`.

7. **Testing, CI/CD & Deployment Evidence (~1 page)**
   - 37 Jest/Vitest unit tests across 12 suites.
   - Live PostgreSQL E2E tests including `Promise.all` concurrent accept race test (`[200, 409]`).
   - 24-request Postman collection executed automatically via Newman in GitHub Actions CI.
   - Deployment links (Vercel + Render + Neon) and team Agile board / commit history evidence.
