import { format } from 'date-fns'
import type { Column, Row, RowWithIndex } from './dataTable.types'
import { ColumnType } from './dataTable.types'
import {
  DATETIME_OP_ALL,
  DatetimeFilterOp,
  NUMBER_OP_LABELS,
  NUMBER_OPS,
  NumberFilterOp,
} from './dataTable.constants'

function parseNumberFilter(
  filterValue: string
): { op: NumberFilterOp; num: number } | null {
  const s = (filterValue ?? '').trim()
  if (!s) return null
  const [op, rest] = s.split(':')
  const numStr = rest !== undefined ? rest.trim() : ''
  if (numStr === '') return null
  const num = Number(numStr)
  if (Number.isNaN(num)) return null
  return NUMBER_OPS.includes(op as NumberFilterOp)
    ? { op: op as NumberFilterOp, num }
    : { op: NumberFilterOp.Equals, num }
}

const DATETIME_OPS = [
  DatetimeFilterOp.Equals,
  DatetimeFilterOp.Before,
  DatetimeFilterOp.After,
] as const

function parseDatetimeFilter(
  filterValue: string
): { op: (typeof DATETIME_OPS)[number]; iso: string } | null {
  const s = (filterValue ?? '').trim()
  if (!s) return null
  const [op, iso] = s.split(':')
  if (!iso && DATETIME_OPS.includes(op as (typeof DATETIME_OPS)[number]))
    return null
  if (DATETIME_OPS.includes(op as (typeof DATETIME_OPS)[number])) {
    const dateStr = iso ?? op
    if (!dateStr) return null
    return { op: op as (typeof DATETIME_OPS)[number], iso: dateStr }
  }
  return { op: DatetimeFilterOp.Equals, iso: s }
}

export function parseNumberFilterValue(value: string): {
  op: string
  num: string
} {
  const raw = (value ?? '').trim()
  if (!raw) return { op: NumberFilterOp.Equals, num: '' }
  const [op, rest] = raw.split(':')
  return NUMBER_OPS.includes(op as NumberFilterOp)
    ? { op, num: rest ?? '' }
    : { op: NumberFilterOp.Equals, num: raw }
}

export function formatNumberFilterValue(op: string, num: string): string {
  return `${op}:${num}`
}

export function parseDatetimeFilterValue(value: string): {
  op: string
  date: string
} {
  const raw = (value ?? '').trim()
  if (!raw) return { op: DATETIME_OP_ALL, date: '' }
  const [op, rest] = raw.split(':')
  if (DATETIME_OPS.includes(op as (typeof DATETIME_OPS)[number])) {
    const date = rest ?? ''
    return { op, date: date.slice(0, 10) }
  }
  return { op: DATETIME_OP_ALL, date: raw.slice(0, 10) }
}

export function formatDatetimeFilterValue(op: string, date: string): string {
  const effectiveOp = op === DATETIME_OP_ALL ? 'equals' : op
  return `${effectiveOp}:${date}`
}

export function formatFilterLabel(column: Column, value: string): string {
  const raw = (value ?? '').trim()
  if (!raw) return '(empty)'
  switch (column.type) {
    case ColumnType.String:
      return `contains: ${raw}`
    case ColumnType.Number: {
      const { op, num } = parseNumberFilterValue(value)
      if (num === '') return '(no value)'
      return `${NUMBER_OP_LABELS[op as NumberFilterOp] ?? op} ${num}`
    }
    case ColumnType.Boolean:
      return raw === 'true' ? 'true' : 'false'
    case ColumnType.Datetime: {
      const { op, date } = parseDatetimeFilterValue(value)
      if (!date) return '(no date)'
      const d = new Date(date + 'T12:00:00')
      const opLabel = op === DATETIME_OP_ALL ? DatetimeFilterOp.Equals : op
      return `${opLabel} ${format(d, 'MMM d, yyyy')}`
    }
    default:
      return raw
  }
}

export function filterByColumn(
  row: Row,
  column: Column,
  filterValue: string
): boolean {
  const raw = (filterValue ?? '').trim()
  if (!raw) return true

  const v = row[column.id]

  switch (column.type) {
    case ColumnType.Boolean:
      return String(v) === String(raw)
    case ColumnType.Number: {
      const parsed = parseNumberFilter(raw)
      if (!parsed) return true
      const rowNum = Number(v)
      if (Number.isNaN(rowNum)) return false
      const { op, num } = parsed
      switch (op) {
        case NumberFilterOp.Gt:
          return rowNum > num
        case NumberFilterOp.Gte:
          return rowNum >= num
        case NumberFilterOp.Lt:
          return rowNum < num
        case NumberFilterOp.Lte:
          return rowNum <= num
        case NumberFilterOp.Equals:
          return rowNum === num
        default:
          return true
      }
    }
    case ColumnType.Datetime: {
      const parsed = parseDatetimeFilter(raw)
      if (!parsed) return true
      const rowDate = v ? new Date(String(v)) : null
      const filterDate = new Date(parsed.iso)
      if (!rowDate || Number.isNaN(rowDate.getTime())) return false
      if (Number.isNaN(filterDate.getTime())) return true
      const toYmd = (d: Date) =>
        `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      const rowYmd = toYmd(rowDate)
      const filterYmd = toYmd(filterDate)
      switch (parsed.op) {
        case DatetimeFilterOp.Equals:
          return rowYmd === filterYmd
        case DatetimeFilterOp.Before:
          return rowDate.getTime() < filterDate.getTime()
        case DatetimeFilterOp.After:
          return rowDate.getTime() > filterDate.getTime()
        default:
          return true
      }
    }
    case ColumnType.String:
    default:
      return String(v).toLowerCase().includes(raw.toLowerCase())
  }
}

export function compareByColumn(
  a: RowWithIndex,
  b: RowWithIndex,
  column: Column,
  dir: 'asc' | 'desc'
): number {
  const mult = dir === 'asc' ? 1 : -1
  const va = a.row[column.id]
  const vb = b.row[column.id]

  switch (column.type) {
    case ColumnType.Number: {
      const na = Number(va)
      const nb = Number(vb)
      return mult * (na - nb)
    }
    case ColumnType.Boolean:
      return mult * (Number(va) - Number(vb))
    case ColumnType.Datetime: {
      const ta = va ? new Date(String(va)).getTime() : 0
      const tb = vb ? new Date(String(vb)).getTime() : 0
      return mult * (ta - tb)
    }
    case ColumnType.String:
    default:
      return mult * String(va).localeCompare(String(vb))
  }
}

export function filterRow(
  row: Row,
  columns: Column[],
  filters: Record<string, string[]>
): boolean {
  return columns.every((col) => {
    const values = filters[col.id] ?? []
    const nonEmpty = values.filter((v) => (v ?? '').trim() !== '')
    if (nonEmpty.length === 0) return true
    return nonEmpty.some((fv) => filterByColumn(row, col, fv))
  })
}

export function sortRows(
  rows: RowWithIndex[],
  columns: Column[],
  sortId: string,
  sortDir: 'asc' | 'desc'
): RowWithIndex[] {
  const col = columns.find((c) => c.id === sortId)
  if (!col) return rows
  return [...rows].sort((a, b) =>
    compareByColumn(a, b, col, sortDir)
  )
}
