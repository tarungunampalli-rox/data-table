import initSqlJs from 'sql.js'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const dbPath = process.env.SQLITE_PATH ?? path.join(__dirname, 'data.sqlite')

let db = null

export function getDbPath() {
  return dbPath
}

export async function initDb() {
  const SQL = await initSqlJs()
  const existed = fs.existsSync(dbPath)
  if (existed) {
    const buf = fs.readFileSync(dbPath)
    db = new SQL.Database(buf)
  } else {
    db = new SQL.Database()
  }
  initSchema()
  return { existed }
}

export function getDb() {
  return db
}

function run(sql, params = []) {
  db.run(sql, params)
}

function execQuery(sql, params = []) {
  const stmt = db.prepare(sql)
  stmt.bind(params)
  const rows = []
  while (stmt.step()) {
    rows.push(stmt.getAsObject())
  }
  stmt.free()
  return rows
}

export function initSchema() {
  db.run(`
    CREATE TABLE IF NOT EXISTS rows (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      email TEXT NOT NULL,
      work_email TEXT NOT NULL,
      company_name TEXT NOT NULL,
      created_at TEXT NOT NULL,
      last_modified_at TEXT NOT NULL
    )
  `)
  db.run(`
    CREATE TABLE IF NOT EXISTS cell_states (
      row_id INTEGER NOT NULL,
      column_id TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('QUEUED', 'RUNNING', 'FINISHED', 'FAILED')),
      queued_at INTEGER,
      queue_duration_ms INTEGER,
      running_at INTEGER,
      run_duration_ms INTEGER,
      updated_at INTEGER NOT NULL,
      PRIMARY KEY (row_id, column_id),
      FOREIGN KEY (row_id) REFERENCES rows(id)
    )
  `)
  db.run(`CREATE INDEX IF NOT EXISTS idx_cell_states_status ON cell_states(status)`)
  db.run(`CREATE INDEX IF NOT EXISTS idx_cell_states_queued_at ON cell_states(queued_at)`)
  db.run(`CREATE INDEX IF NOT EXISTS idx_cell_states_running_at ON cell_states(running_at)`)
}

export function persist() {
  if (!db) return
  const data = db.export()
  fs.writeFileSync(dbPath, Buffer.from(data))
}

const DB_COL_TO_FIELD = {
  first_name: 'firstName',
  last_name: 'lastName',
  email: 'email',
  work_email: 'workEmail',
  company_name: 'companyName',
}

const FIELD_TO_DB = Object.fromEntries(
  Object.entries(DB_COL_TO_FIELD).map(([k, v]) => [v, k])
)

export function getAllRowsWithCellStates() {
  const rows = execQuery(`
    SELECT id, first_name, last_name, email, work_email, company_name, created_at, last_modified_at
    FROM rows
    ORDER BY id
  `)

  const cellStates = execQuery(`SELECT row_id, column_id, status FROM cell_states`)
  const cellsByRow = new Map()
  for (const c of cellStates) {
    if (!cellsByRow.has(c.row_id)) cellsByRow.set(c.row_id, {})
    cellsByRow.get(c.row_id)[c.column_id] = c.status
  }

  return rows.map((r) => {
    const cells = cellsByRow.get(r.id) ?? {}
    const row = {
      id: r.id,
      createdAt: r.created_at,
      lastModifiedAt: r.last_modified_at,
    }
    for (const [dbCol, fieldId] of Object.entries(DB_COL_TO_FIELD)) {
      row[fieldId] = {
        name: fieldId,
        value: r[dbCol] ?? '',
        state: cells[fieldId] ?? null,
      }
    }
    return row
  })
}

export function getRowIds() {
  return execQuery('SELECT id FROM rows').map((r) => r.id)
}

function shuffle(array) {
  const a = [...array]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/**
 * Returns up to targetCount cells to queue, at most one per row.
 * Each cell is a random (row, column) from columnIds that is not already QUEUED or RUNNING.
 */
export function getCellsToQueueProportional(columnIds, targetCount) {
  const rowIds = execQuery('SELECT id FROM rows').map((r) => r.id)
  if (rowIds.length === 0 || targetCount < 1) return []

  const existing = execQuery(`
    SELECT row_id, column_id FROM cell_states
    WHERE status IN ('QUEUED', 'RUNNING')
  `)
  const inProgress = new Set(existing.map((e) => `${e.row_id}:${e.column_id}`))

  const result = []
  const shuffledRows = shuffle(rowIds)
  const rowsToPick = Math.min(targetCount, shuffledRows.length)

  for (let i = 0; i < rowsToPick; i++) {
    const rowId = shuffledRows[i]
    const availableCols = columnIds.filter(
      (colId) => !inProgress.has(`${rowId}:${colId}`)
    )
    if (availableCols.length === 0) continue
    const columnId =
      availableCols[Math.floor(Math.random() * availableCols.length)]
    result.push({ rowId, columnId })
    inProgress.add(`${rowId}:${columnId}`)
  }
  return result
}

export function setCellQueued(rowId, columnId, nowMs, queueDurationMs, runDurationMs) {
  run(
    `INSERT OR REPLACE INTO cell_states (row_id, column_id, status, queued_at, queue_duration_ms, running_at, run_duration_ms, updated_at)
     VALUES (?, ?, 'QUEUED', ?, ?, NULL, ?, ?)`,
    [rowId, columnId, nowMs, queueDurationMs, runDurationMs, nowMs]
  )
}

export function getCellsDueQueuedToRunning(nowMs) {
  return execQuery(
    `SELECT row_id, column_id, run_duration_ms
     FROM cell_states
     WHERE status = 'QUEUED' AND queued_at IS NOT NULL AND queue_duration_ms IS NOT NULL
       AND (queued_at + queue_duration_ms) <= ?`,
    [nowMs]
  )
}

export function getCellsDueRunningToFinal(nowMs) {
  return execQuery(
    `SELECT row_id, column_id
     FROM cell_states
     WHERE status = 'RUNNING' AND running_at IS NOT NULL AND run_duration_ms IS NOT NULL
       AND (running_at + run_duration_ms) <= ?`,
    [nowMs]
  )
}

export function setCellRunning(rowId, columnId, nowMs) {
  run(
    `UPDATE cell_states SET status = 'RUNNING', running_at = ?, updated_at = ?
     WHERE row_id = ? AND column_id = ?`,
    [nowMs, nowMs, rowId, columnId]
  )
}

export function setCellFinished(rowId, columnId, nowMs, outcome) {
  run(
    `UPDATE cell_states SET status = ?, updated_at = ?
     WHERE row_id = ? AND column_id = ?`,
    [outcome, nowMs, rowId, columnId]
  )
}

export function insertRow(row) {
  run(
    `INSERT INTO rows (first_name, last_name, email, work_email, company_name, created_at, last_modified_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      row.firstName,
      row.lastName,
      row.email,
      row.workEmail,
      row.companyName,
      row.createdAt,
      row.lastModifiedAt,
    ]
  )
  const r = execQuery('SELECT last_insert_rowid() AS id')
  return r[0]?.id ?? null
}

export function getRowCount() {
  const r = execQuery('SELECT COUNT(*) AS n FROM rows')
  return r[0]?.n ?? 0
}

const UPDATABLE_COLUMN_IDS = ['firstName', 'lastName', 'email', 'workEmail', 'companyName']

export function getCellState(rowId, columnId) {
  const rows = execQuery(
    'SELECT status FROM cell_states WHERE row_id = ? AND column_id = ?',
    [rowId, columnId]
  )
  return rows[0]?.status ?? null
}

/**
 * Update a single cell. Returns { success: true } or { error: code, message }.
 * - Cannot update when cell state is QUEUED or RUNNING.
 * - FAILED: update data and set state to FINISHED.
 * - FINISHED or no state: update data only (ensure cell state is FINISHED if missing).
 */
export function updateCell(rowId, columnId, value) {
  if (!UPDATABLE_COLUMN_IDS.includes(columnId)) {
    return { error: 'INVALID_COLUMN', message: 'Unknown or non-editable column' }
  }
  const dbCol = FIELD_TO_DB[columnId]
  if (!dbCol) return { error: 'INVALID_COLUMN', message: 'Unknown column' }

  const rowExists = execQuery('SELECT id FROM rows WHERE id = ?', [rowId])
  if (rowExists.length === 0) {
    return { error: 'NOT_FOUND', message: 'Row not found' }
  }

  const state = getCellState(rowId, columnId)
  if (state === 'QUEUED' || state === 'RUNNING') {
    return {
      error: 'CELL_LOCKED',
      message: 'Cannot update cell while it is QUEUED or RUNNING',
    }
  }

  const nowMs = Date.now()
  const nowIso = new Date(nowMs).toISOString()

  run(
    `UPDATE rows SET ${dbCol} = ?, last_modified_at = ? WHERE id = ?`,
    [value ?? '', nowIso, rowId]
  )

  if (state === 'FAILED' || state === null) {
    if (state === 'FAILED') {
      run(
        `UPDATE cell_states SET status = 'FINISHED', updated_at = ? WHERE row_id = ? AND column_id = ?`,
        [nowMs, rowId, columnId]
      )
    } else {
      run(
        `INSERT INTO cell_states (row_id, column_id, status, updated_at) VALUES (?, ?, 'FINISHED', ?)`,
        [rowId, columnId, nowMs]
      )
    }
  }

  return { success: true }
}
