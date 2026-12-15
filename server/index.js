import express from 'express'
import { faker } from '@faker-js/faker'
import {
  initDb,
  persist,
  getAllRowsWithCellStates,
  getCellsToQueueProportional,
  setCellQueued,
  getCellsDueQueuedToRunning,
  getCellsDueRunningToFinal,
  setCellRunning,
  setCellFinished,
  insertRow,
  getRowCount,
  getDbPath,
  updateCell,
} from './db.js'

const app = express()
app.use(express.json())
const PORT = process.env.PORT ?? 3001

const COLUMN_IDS = [
  'firstName',
  'lastName',
  'email',
  'workEmail',
  'companyName',
  'createdAt',
  'lastModifiedAt',
]
const COLUMN_IDS_TO_REQUEUE = ['email', 'workEmail', 'companyName']

function generatePersonRow() {
  const createdAt = faker.date.past({ years: 2 })
  const lastModifiedAt = faker.date.between({
    from: createdAt,
    to: new Date(),
  })
  return {
    firstName: faker.person.firstName(),
    lastName: faker.person.lastName(),
    email: faker.internet.email(),
    workEmail: faker.internet.email({ allowSpecialCharacters: false }),
    companyName: faker.company.name(),
    createdAt: createdAt.toISOString(),
    lastModifiedAt: lastModifiedAt.toISOString(),
  }
}

function seedIfEmpty() {
  if (getRowCount() > 0) return
  const count = 50
  for (let i = 0; i < count; i++) {
    const row = generatePersonRow()
    insertRow(row)
  }
  console.log(`Seeded ${count} rows`)
}

function tickCellStates() {
  const nowMs = Date.now()

  const queuedToRunning = getCellsDueQueuedToRunning(nowMs)
  for (const c of queuedToRunning) {
    setCellRunning(c.row_id, c.column_id, nowMs)
  }

  const runningToFinal = getCellsDueRunningToFinal(nowMs)
  for (const c of runningToFinal) {
    const outcome = Math.random() < 0.95 ? 'FINISHED' : 'FAILED'
    setCellFinished(c.row_id, c.column_id, nowMs, outcome)
  }

  const rowCount = getRowCount()
  const numToQueue = Math.max(1, Math.floor(rowCount * 0.01))
  const cells = getCellsToQueueProportional(COLUMN_IDS_TO_REQUEUE, numToQueue)
  for (const cell of cells) {
    const queueDurationMs = (1 + Math.random() * 2) * 1000
    const runDurationMs = (1 + Math.random() * 199) * 1000
    setCellQueued(cell.rowId, cell.columnId, nowMs, queueDurationMs, runDurationMs)
  }
}

function addNewRows() {
  const count = Math.floor(Math.random() * 11)
  if (count === 0) return
  for (let i = 0; i < count; i++) {
    insertRow(generatePersonRow())
  }
  if (count > 0) console.log(`Added ${count} new row(s)`)
}

async function start() {
  const { existed } = await initDb()
  seedIfEmpty()
  const rowCount = getRowCount()
  console.log(
    `Database: ${getDbPath()} (${existed ? 'loaded existing' : 'new file'}, ${rowCount} rows)`
  )

  setInterval(tickCellStates, 1000)

  function scheduleAddRows() {
    const delayMs = 5000 + Math.random() * 5000
    setTimeout(() => {
      addNewRows()
      scheduleAddRows()
    }, delayMs)
  }
  scheduleAddRows()

  setInterval(persist, 3000)

  app.get('/api/rows', (req, res) => {
    const rows = getAllRowsWithCellStates()
    res.json({ rows })
  })

  app.patch('/api/rows/:rowId/cells/:columnId', (req, res) => {
    const rowId = parseInt(req.params.rowId, 10)
    const columnId = req.params.columnId
    if (Number.isNaN(rowId) || rowId < 1) {
      return res.status(400).json({ error: 'INVALID_ROW_ID', message: 'Invalid row id' })
    }
    const value = req.body?.value
    if (value === undefined) {
      return res.status(400).json({ error: 'MISSING_VALUE', message: 'Body must include value' })
    }
    const result = updateCell(rowId, columnId, typeof value === 'string' ? value : String(value))
    if (result.error) {
      if (result.error === 'NOT_FOUND') return res.status(404).json(result)
      if (result.error === 'CELL_LOCKED') return res.status(409).json(result)
      return res.status(400).json(result)
    }
    res.json(result)
  })

  app.listen(PORT, () => {
    console.log(`Data API listening on http://localhost:${PORT}`)
  })
}

start().catch((err) => {
  console.error(err)
  process.exit(1)
})
