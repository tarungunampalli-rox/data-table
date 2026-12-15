import { format } from 'date-fns'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'
import { cn } from '@/lib/utils'
import type { CellValue, CellStatus, Column } from './dataTable.types'
import { ColumnType, StringInputType } from './dataTable.types'

const INPUT_CLASS =
  'box-border block h-full min-h-0 w-full min-w-0 rounded-none border-0 bg-transparent px-2 py-1.5 m-0 text-sm truncate shadow-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50'

const CELL_STATUS_BASE =
  'box-border flex h-full min-h-0 w-full min-w-0 items-center overflow-hidden px-2 py-1.5 m-0 text-sm'

function formatCellValue(value: CellValue, column: Column): string {
  if (value == null || value === '') return ''
  if (column.type === ColumnType.Datetime) {
    const d = new Date(String(value))
    return Number.isNaN(d.getTime()) ? String(value) : format(d, 'PPp')
  }
  if (column.type === ColumnType.Number) return String(value)
  if (column.type === ColumnType.Boolean) return value ? 'true' : 'false'
  return String(value)
}

export interface DataTableCellProps {
  column: Column
  value: CellValue
  cellStatus?: CellStatus
  onChange: (value: CellValue) => void
  disabled: boolean
}

export function DataTableCell({
  column,
  value,
  cellStatus,
  onChange,
  disabled,
}: DataTableCellProps) {
  const { type } = column
  const inputType = column.inputType ?? StringInputType.Input

  if (cellStatus === 'QUEUED') {
    return (
      <div className={cn(CELL_STATUS_BASE, 'text-muted-foreground')}>
        <span className="cell-shimmer truncate">Queued...</span>
      </div>
    )
  }

  if (cellStatus === 'RUNNING') {
    return (
      <div className={cn(CELL_STATUS_BASE, 'text-muted-foreground')}>
        <span className="cell-shimmer truncate">Running...</span>
      </div>
    )
  }

  if (cellStatus === 'FAILED') {
    return (
      <div className={cn(CELL_STATUS_BASE, 'font-medium text-destructive')}>
        <span className="truncate">Failed</span>
      </div>
    )
  }

  if (cellStatus === 'FINISHED') {
    return (
      <div className={cn(CELL_STATUS_BASE, 'text-foreground')}>
        <span className="block min-w-0 truncate">
          {formatCellValue(value, column)}
        </span>
      </div>
    )
  }

  if (type === ColumnType.Boolean) {
    return (
      <div className="flex h-full min-h-0 w-full min-w-0 items-center overflow-hidden px-2 py-1.5 m-0">
        <Checkbox
          checked={Boolean(value)}
          onCheckedChange={(checked) => onChange(checked === true)}
          disabled={disabled}
        />
      </div>
    )
  }

  if (type === ColumnType.Number) {
    return (
      <Input
        type="number"
        value={value ?? ''}
        onChange={(e) =>
          onChange(e.target.value === '' ? '' : Number(e.target.value))
        }
        disabled={disabled}
        className={INPUT_CLASS}
      />
    )
  }

  if (type === ColumnType.Datetime) {
    const iso = value ? String(value) : ''
    const local =
      iso && !Number.isNaN(new Date(iso).getTime())
        ? new Date(iso).toISOString().slice(0, 16)
        : ''
    return (
      <Input
        type="datetime-local"
        value={local}
        onChange={(e) => {
          const v = e.target.value
          onChange(v ? new Date(v).toISOString() : '')
        }}
        disabled={disabled}
        className={INPUT_CLASS}
      />
    )
  }

  if (inputType === StringInputType.Textarea) {
    return (
      <textarea
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        rows={2}
        className={cn(INPUT_CLASS, 'resize-y overflow-hidden placeholder:text-muted-foreground')}
      />
    )
  }

  return (
    <Input
      type="text"
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled}
      className={INPUT_CLASS}
    />
  )
}
