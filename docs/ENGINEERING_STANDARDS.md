# Engineering Standards & Git Workflow (Module M1)

## 1. Monorepo Layout

```text
VialRelay/
├── .github/
│   ├── ISSUE_TEMPLATE/module_task.md
│   ├── PULL_REQUEST_TEMPLATE.md
│   └── workflows/ci.yml
├── client/                 # React 19 + Vite frontend (Apothecary Ledger UI)
├── server/                 # NestJS + TypeORM + PostgreSQL backend API
├── docs/                   # Architecture, ERD, engineering standards & reports
├── postman/                # Postman collections & Newman CI environments
├── docker-compose.yml      # Local PostgreSQL 16 + pgAdmin 4
└── package.json            # Workspace scripts, Husky, Commitlint & Prettier
```

## 2. Branching Model

- `main` — Protected release branch; deployable at every commit.
- `dev` — Integration branch for completed module PRs.
- `feat/<module>-<short-slug>` — Feature branches (e.g., `feat/m2-typeorm-entities`, `feat/m7-loan-workflow`).
- `fix/<module>-<short-slug>` — Bugfix branches.

**Pull Request Rules:**

1. Open PR targeting `dev` (or `dev` -> `main` at milestone boundaries).
2. Require **green GitHub Actions CI** (`server-quality-and-build` + `client-quality-and-build`) and **1 teammate review**.
3. Never commit `.env` files, API keys, or raw passwords.

## 3. Conventional Commits

Enforced via Husky + Commitlint (`commit-msg` hook):

- `feat(m3): implement jwt refresh rotation`
- `fix(m7): lock source batch row during loan acceptance`
- `chore(m1): configure husky and github actions ci`
- `docs(m2): add entity relationship diagram`
- `test(m12): add postman assertions for forbidden role`

## 4. Agile Board Columns (GitHub Projects)

1. **Backlog** — Scoped tasks mapped to modules `M1`–`M12`
2. **Sprint** — Committed tasks for the active milestone (`M1 Proposal`, `M2 Backend`, `M3 Frontend`, `M4 Final`)
3. **In Progress** — Actively worked on by an assigned member
4. **Review** — Open PR awaiting teammate review + green CI
5. **Done** — Merged and verified
