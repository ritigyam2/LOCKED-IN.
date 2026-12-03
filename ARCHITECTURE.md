# LOCKED IN. — Backend & Reliability Architecture

## 1. Layered Architecture

```text
React UI Components (Home, Subject Progress, End-Sem Plan, Self-Care, Modals)
        │
        ▼
Application State Layer (src/context/StudyContext.jsx + src/domain/progress.js)
        │
        ▼
Repository Layer (src/services/StudyRepository.js + src/shared/validation.js)
        │                          │
        ▼                          ▼
Offline Cache & Op Queue     REST API (server/server.js)
(localStorage v2)                  │
                                   ▼
                             Normalized SQLite DB (server/db.js via node:sqlite)
```

- **UI isolation**: React components never touch `localStorage`, SQL, or `fetch` directly.
- **Single source of truth**: `units.completed` is canonical; subject percentages, overall completion percentage, and daily task counts are derived deterministically via `src/domain/progress.js`.

## 2. Persistence & Data Model

The SQLite database (`server/data/locked-in.sqlite` by default, WAL mode, `PRAGMA foreign_keys = ON`) stores normalized tables with primary keys, foreign keys, `CHECK`, and `UNIQUE` constraints:

- `schema_meta`: tracks `schema_version` (`2`)
- `subjects`: 7 subjects (`id` PK, metadata)
- `units`: 41 syllabus units (`id` PK, `subject_id` FK, `UNIQUE(subject_id, unit_number)`, `completed IN (0,1)`, `completed_at`)
- `exams`: 7 exam records (`id` PK, `subject_id` FK, `exam_date`)
- `daily_plans` & `daily_extra_tasks`: Dec 3–Dec 20 schedule & revision/practice anchors
- `custom_date_tasks`: user-added daily tasks (`plan_date` indexed)
- `calendar_events`: personal calendar events (`event_date` indexed)
- `self_care_habits` & `self_care_entries`: habits and date-keyed completions (`UNIQUE(habit_id, entry_date)`)
- `preferences`: persistent settings (`soundEnabled`)
- `migrations_log`: ensures v1 → v2 migrations execute at most once

## 3. Safe Migration & Offline Resilience

- Existing `locked-in-study-tracker-v1` browser data is validated via `sanitizeLegacyState`, copied to `locked-in-study-tracker-v2` without prematurely deleting v1, and idempotently migrated into SQLite via `POST /api/migrate`.
- Malformed JSON in `localStorage` is backed up to `locked-in-study-tracker-corrupt-backup` instead of silently disappearing.
- Mutations are serialized through an ordered `opChain` and `locked-in-pending-ops-v2` queue so rapid clicks or temporary network/server unavailability never drop checkbox toggles or events.

## 4. Environment Variables

See `.env.example`:

- `PORT` (default `3001`)
- `DB_PATH` (default `./server/data/locked-in.sqlite`)
- `BACKUP_DIR` (default `./backups`)
- `LOG_LEVEL` (`info` or `debug`)

## 5. Development, Testing & Backup/Recovery

- **Run full stack (API + Vite dev server):** `npm run dev`
- **Run test suite:** `npm test`
- **Build production bundle:** `npm run build`
- **Run production server (API + `dist/`):** `npm start`
- **Health check endpoint:** `GET /api/health`
- **Create SQLite online backup:** `npm run backup`
- **Restore from backup (with integrity check & pre-restore snapshot):** `npm run restore -- backups/<file>.sqlite`
