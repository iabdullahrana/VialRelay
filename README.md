# VialRelay

> **Inter-Hospital Emergency Biologic Borrowing & IOU Clearinghouse**  
> CS-301L Semester Project · React (Vite) · NestJS · PostgreSQL + TypeORM · GitHub Actions · Postman

VialRelay replaces paper binders and emergency WhatsApp chats used by hospital pharmacies to borrow near-expiry, high-cost emergency biologics (antivenom, rabies immunoglobulin, antitoxins) with a lot-tracked unit-loan workflow and server-side chain-of-custody audit ledger.

---

## Repository Structure

| Path                 | Responsibility                                                            |
| :------------------- | :------------------------------------------------------------------------ |
| `client/`            | React + Vite frontend (`Apothecary Ledger` design system)                 |
| `server/`            | NestJS REST API, Joi-validated configuration & TypeORM PostgreSQL layer   |
| `docs/`              | Architecture diagrams, ERD, engineering standards & project documentation |
| `postman/`           | Automated Postman test collection & Newman local/CI environments          |
| `.github/`           | GitHub Actions CI (`ci.yml`), PR & module issue templates                 |
| `docker-compose.yml` | Local PostgreSQL 16 (`:5433`) + pgAdmin 4 (`:5050`)                       |

---

## Quick Start (< 5 Minutes)

### 1. Prerequisites

- **Node.js** `>= 20.x` and **npm** `>= 10.x`
- **Docker Desktop** (for containerized PostgreSQL 16 + pgAdmin) _or_ local **PostgreSQL 16+**

### 2. Install Dependencies

```bash
npm run install:all
```

### 3. Configure Environment Variables

Copy the committed `.env.example` templates (never commit `.env` files):

```bash
# Windows PowerShell
Copy-Item .env.example .env
Copy-Item server/.env.example server/.env
Copy-Item client/.env.example client/.env
```

> **Note:** `docker-compose.yml` maps PostgreSQL to host port `5433` by default so it coexists cleanly if you already run native PostgreSQL on `5432`. Adjust `DATABASE_URL` in `server/.env` to `:5433` (Docker) or `:5432` (native local Postgres).

### 4. Start PostgreSQL & Applications

```bash
# Start Docker Postgres + pgAdmin (skip if using native local PostgreSQL)
npm run db:up

# Launch NestJS API (http://localhost:4000/api/v1/health) + Vite Client (http://localhost:5173)
npm run dev
```

---

## Workspace Scripts

| Command                     | Description                                                               |
| :-------------------------- | :------------------------------------------------------------------------ |
| `npm run dev`               | Run `server` (watch mode) and `client` (Vite HMR) concurrently            |
| `npm run lint`              | Run ESLint across `server` and `client`                                   |
| `npm test`                  | Run NestJS Jest unit tests                                                |
| `npm run build`             | Build production bundles for `server` and `client`                        |
| `npm run format`            | Format codebase with shared Prettier config                               |
| `npm run db:up` / `db:down` | Start or stop Docker PostgreSQL + pgAdmin containers                      |
| `npm run migration:run`     | Run pending TypeORM PostgreSQL migrations (`synchronize: false`)          |
| `npm run migration:revert`  | Revert the latest PostgreSQL migration                                    |
| `npm run seed`              | Idempotently seed 6 hospitals, 8 drugs, 40 batches, 12 loans & demo users |

---

## Database Schema & Demo Credentials

See [docs/ERD.md](./docs/ERD.md) for the 7-entity Mermaid ERD, PostgreSQL `CHECK` / `UNIQUE` constraints, and demo accounts (`admin@vialrelay.org` and 6 hospital pharmacists).

---

## Engineering Standards

See [docs/ENGINEERING_STANDARDS.md](./docs/ENGINEERING_STANDARDS.md) for our branching workflow (`main` ← `dev` ← `feat/*`), Conventional Commits rules, and GitHub Projects Agile board conventions.
