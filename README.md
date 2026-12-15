# Data Table

A full-stack demo: a virtualized, filterable, sortable data table backed by a small Node API and SQLite. Rows represent person records; each cell can be in a processing state (queued → running → finished/failed), which the UI reflects with status labels and optional shimmer.

---

## Architecture overview

| Layer | Role |
|-------|------|
| **Frontend** | React + Vite. Table built from core components (DataTable, DataTableHeader, DataTableRow, DataTableCell). Polls `/api/rows` every 1s via React Query. Renders cell value or status (Queued… / Running… / Failed / value). |
| **Backend** | Express on port 3001. Serves `GET /api/rows` from in-memory SQLite (sql.js), persisted to `server/data.sqlite` every 3s. Seeds 50 rows if empty; every 1s advances cell state machine and enqueues one cell; every 5–10s adds 0–10 new rows. |
| **Data** | Rows are person records (name, email, company, timestamps). Per-cell state is stored in `cell_states` and returned as `{ name, value, state }` per field. |

The frontend does not run migrations; the server creates the schema and seeds on startup.

---

## Tech stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Radix/shadcn, TanStack React Query, TanStack Virtual.
- **Backend:** Node (ESM), Express, sql.js (SQLite in-process), @faker-js/faker.

---

## Getting started

```bash
pnpm install
```

**Run backend only** (API on http://localhost:3001):

```bash
pnpm run server
```

**Run frontend only** (Vite dev server; proxies `/api` to backend if it’s running):

```bash
pnpm run dev
```

**Run both** (one terminal):

```bash
pnpm run dev:all
```

**Build for production:**

```bash
pnpm run build
```

**Reset the database:** The server keeps the DB in memory (sql.js) and writes it to disk every 3s. Any running server will recreate the file, so you must ensure **no server process is running** (check all terminals and kill any `node server/index.js`), then delete the file and start again.

```bash
# 1. Kill any running server (all terminals / background):
pkill -f "node server/index.js"

# 2. Confirm the file is gone:
ls server/data.sqlite   # should be "No such file or directory"

# 3. If it still exists, remove it:
rm -f server/data.sqlite

# 4. Start the server (you should see "new file, 50 rows" in the log):
pnpm run server
```

Or use a custom path: `SQLITE_PATH=/path/to/db.sqlite pnpm run server` (delete that file to reset).

---

## Project structure

```
├── server/
│   ├── index.js      # Express app, intervals, GET /api/rows
│   ├── db.js         # SQLite (sql.js) schema, queries, persist
│   └── data.sqlite   # Persisted DB (gitignored)
├── src/
│   ├── components/
│   │   ├── core/     # DataTable, DataTableHeader, DataTableRow, DataTableCell, etc.
│   │   └── ui/       # shadcn primitives
│   ├── types/        # PersonRow, PersonRowField, CellStatus
│   ├── App.tsx       # Query, map API → table rows, render DataTable
│   └── main.tsx      # QueryClientProvider, refetchInterval: 5s
└── vite.config.js    # Proxy /api → localhost:3001
```

---

## API: GET /api/rows

**Response:** `{ rows: PersonRow[] }`

Rows are person records. Plain fields: `id`, `createdAt`, `lastModifiedAt`. Data fields (`firstName`, `lastName`, `email`, `workEmail`, `companyName`) are objects with `name`, `value`, and `state` (cell processing state or `null`).

**TypeScript (frontend contract):**

```ts
type CellStatus = 'QUEUED' | 'RUNNING' | 'FINISHED' | 'FAILED'

interface PersonRowField {
  name: string
  value: string
  state: CellStatus | null
}

interface PersonRow {
  id: number
  createdAt: string
  lastModifiedAt: string
  firstName: PersonRowField
  lastName: PersonRowField
  email: PersonRowField
  workEmail: PersonRowField
  companyName: PersonRowField
}
```

**Sample row:**

```json
{
  "id": 1,
  "createdAt": "2024-09-15T14:53:37.620Z",
  "lastModifiedAt": "2025-09-24T04:11:39.740Z",
  "firstName": { "name": "firstName", "value": "Deanna", "state": "FINISHED" },
  "lastName": { "name": "lastName", "value": "Medhurst", "state": null },
  "email": { "name": "email", "value": "Garth3@yahoo.com", "state": "RUNNING" },
  "workEmail": { "name": "workEmail", "value": "Evan.Gutkowski@yahoo.com", "state": null },
  "companyName": { "name": "companyName", "value": "Farrell - Jaskolski", "state": "QUEUED" }
}
```

**UI mapping:** `value` is shown when `state` is `FINISHED` or `null`. For `QUEUED` / `RUNNING` the table shows “Queued…” / “Running…” with a shimmer; for `FAILED` it shows red “Failed”.

---

## Backend behavior

- **Database:** SQLite via sql.js; file at `server/data.sqlite` (or `SQLITE_PATH`). Tables: `rows` (person data), `cell_states` (row_id, column_id, status, timings).
- **Cell state machine:** Every 1s, cells due to leave QUEUED or RUNNING are updated; one random cell (not already queued/running) is set to QUEUED. QUEUED lasts 1–3s, then RUNNING for 1–200s, then FINISHED (95%) or FAILED (5%).
- **New rows:** Every 5–10s, 0–10 new faker-generated rows are appended. Existing rows are only updated in `cell_states`, not replaced.

---

## Polling

The frontend uses React Query with `refetchInterval: 1000` (1 second). No other polling is configured.
