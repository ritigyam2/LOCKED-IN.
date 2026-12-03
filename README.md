# LOCKED IN.

A full-stack personal academic execution and study-tracking platform built with **React 19**, **Vite 6**, **Node.js**, and **SQLite (`node:sqlite`)**. Designed with an offline-first repository pattern, relational data integrity, idempotent schema migrations, and micro-interaction audio feedback.

---

## Key Engineering Highlights

- **Clean Monorepo Separation (`frontend/` · `backend/` · `shared/`)**: Strict boundary between React UI components, domain derivations, client repository/cache layer, shared schema validators, and the SQLite-backed HTTP API.
- **Single Source of Truth**: Canonical unit completion state in SQLite (`units.completed`) dynamically derives subject percentages, master syllabus progress, and daily task counts with zero state drift.
- **Offline-Resilient Synchronization**: `StudyRepository` pairs instant local cache hydration (`localStorage` v2) with a serialized, persisted pending-operation queue (`opChain`), ensuring zero lost checkbox toggles or events during backend downtime or rapid clicking.
- **Safe Idempotent Migrations (`v1 → v2`)**: Legacy browser data is validated, sanitized, backed up on corruption, and migrated atomically inside SQLite `BEGIN IMMEDIATE` transactions with a `migrations_log` guard.
- **Relational Integrity & Security**: Parameterized SQLite queries, foreign-key/CHECK/UNIQUE constraints, 64 KB payload limits, strict real-calendar ISO date validation (`YYYY-MM-DD`), sanitized error responses (no stack leaks), and security headers.
- **Automated Test Suite & CI**: Unit, SQLite constraint, backup/restore, HTTP API integration, and rapid-click race-condition tests run via `node --test` and GitHub Actions CI.

---

## Repository Structure

```text
LOCKED-IN./
├── backend/
│   ├── src/
│   │   ├── db.js                # Normalized SQLite schema, transactions, migrations & VACUUM backups
│   │   └── server.js            # Hardened Node HTTP REST API + static dist serving + /api/health
│   ├── scripts/
│   │   ├── backup-db.mjs        # Consistent online SQLite backup script
│   │   └── restore-db.mjs       # Integrity-checked restore script with pre-restore safety snapshot
│   ├── tests/
│   │   └── db-and-api.test.mjs  # DB constraint, migration, backup/restore & HTTP API tests
│   ├── .env.example             # Optional backend runtime configuration
│   └── package.json
├── frontend/
│   ├── public/
│   │   ├── assets/              # Visual assets & scrapbook elements
│   │   └── sounds/              # 10 micro-interaction WAV sound effects
│   ├── src/
│   │   ├── components/          # Hero, Calendar, CalendarDateModal, DailyPlan, Navigation, etc.
│   │   ├── context/             # StudyContext (reactive state & audio priority orchestration)
│   │   ├── data/                # studyData facade & image attribution registry
│   │   ├── domain/              # Pure deterministic progress derivations
│   │   ├── pages/               # Home, Subject Progress, End-Sem Plan, Self-Care
│   │   ├── services/            # StudyRepository (cache, offline queue & API sync)
│   │   ├── styles/              # Pastel editorial design system
│   │   └── utils/               # SoundManager (Web Audio + priority/cooldown engine)
│   ├── tests/
│   │   ├── domain-and-dates.test.mjs
│   │   └── repository-and-races.test.mjs
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
├── shared/
│   ├── dateUtils.js             # Timezone-safe local YYYY-MM-DD calendar arithmetic
│   ├── logger.js                # Structured error & event logger with secret redaction
│   ├── studyCatalog.js          # Canonical 7-subject / 41-unit / 18-day syllabus & exam catalog
│   └── validation.js            # Shared payload & migration schema validators
├── docs/
│   ├── ARCHITECTURE.md          # Detailed system design, schema, migration & recovery docs
│   └── ci-workflow.yml          # Ready-to-enable GitHub Actions CI workflow
├── scripts/
│   └── dev.mjs                  # Concurrent backend + frontend dev runner
└── package.json                 # npm workspaces root scripts
```

---

## Features

1. **Home** — Calligraphic hero banner, live master syllabus progress (`41` units across `7` subjects), interactive 12-month calendar with automatic today & exam highlights, clickable date modal for exam details and personal event CRUD, and daily checklist with summary.
2. **Subject Progress** — Per-subject completion bands with expandable unit checklists and inline editable syllabus placeholders, synchronized across the app.
3. **End-Sem Plan** — Full chronological Dec 3 – Dec 20 preparation roadmap with phase/exam filters and high-yield practice hit-list.
4. **Self-Care** — Date-keyed daily habit checklist (`10` editable habits) that resets cleanly every day while retaining historical records.
5. **Contextual UI Audio** — Soft micro-interaction sound effects with priority gating and persistent mute toggle.

---

## Quick Start

**Prerequisites:** Node.js `>= 22` (tested on Node `26.7.0` with built-in `node:sqlite`).

```bash
# 1. Install workspace dependencies
npm install

# 2. Start both Backend API (127.0.0.1:3001) and Frontend Dev Server (localhost:5173)
npm run dev
```

Open **http://localhost:5173/** in your browser.

---

## Scripts & Operations

| Command | Description |
| --- | --- |
| `npm run dev` | Run backend API (`:3001`) + Vite frontend (`:5173`) concurrently |
| `npm test` | Run all backend (`db-and-api`) and frontend (`domain`, `races`) tests |
| `npm run build` | Build production frontend bundle into `frontend/dist/` |
| `npm start` | Start production HTTP server (serves `/api/*` + `frontend/dist/`) |
| `npm run backup` | Create an atomic SQLite snapshot in `backups/` via `VACUUM INTO` |
| `npm run restore -- backups/<file>.sqlite` | Integrity-check and restore a SQLite backup safely |

---

## API Endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Service & SQLite readiness check (`schemaVersion`, `unitsCount`) |
| `GET` | `/api/state` | Fetch full canonical study, event, self-care, and preference state |
| `POST` | `/api/migrate` | Idempotent atomic `v1 → v2` migration from browser `localStorage` |
| `PATCH` | `/api/units/:id/completion` | Set unit completion (`{ completed: boolean }`) |
| `PATCH` | `/api/units/:id/meta` | Update unit title/topics |
| `PATCH` | `/api/extra-tasks/:id/completion` | Set revision/practice task completion |
| `POST / PATCH / DELETE` | `/api/custom-tasks` | Manage user-added daily study tasks |
| `POST / PATCH / DELETE` | `/api/events` | Manage personal calendar events |
| `PATCH` | `/api/self-care/entries` | Set habit completion for a specific `YYYY-MM-DD` date |
| `POST / PATCH / DELETE` | `/api/self-care/habits` | Manage daily self-care habits |
| `PATCH` | `/api/preferences` | Persist user preferences (`soundEnabled`) |

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the complete database schema, migration guarantees, and recovery procedures.
