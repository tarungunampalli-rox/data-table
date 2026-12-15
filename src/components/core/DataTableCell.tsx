import type { KeyboardEvent } from 'react'
import { useEffect, useRef } from 'react'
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
  hasLocalEdit?: boolean
  onChange: (value: CellValue) => void
  onSubmit?: () => void
  disabled: boolean
}

export function DataTableCell({
  column,
  value,
  cellStatus,
  hasLocalEdit,
  onChange,
  onSubmit,
  disabled,
}: DataTableCellProps) {
  const { type } = column
  const inputType = column.inputType ?? StringInputType.Input
  const valueRef = useRef<CellValue>(value)
  useEffect(() => {
    valueRef.current = value
  }, [value])

  const statusDisplay =
    cellStatus === 'QUEUED'
      ? 'Queued...'
      : cellStatus === 'RUNNING'
        ? 'Running...'
        : cellStatus === 'FAILED'
          ? 'Failed'
          : null
  const showStatusPlaceholder = statusDisplay && !hasLocalEdit
  const displayValue = showStatusPlaceholder ? statusDisplay : (value ?? '')
  const statusClassName =
    cellStatus === 'QUEUED' || cellStatus === 'RUNNING'
      ? 'text-muted-foreground'
      : cellStatus === 'FAILED'
        ? 'font-medium text-destructive'
        : ''
  const showShimmer = showStatusPlaceholder && (cellStatus === 'QUEUED' || cellStatus === 'RUNNING')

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

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      onSubmit?.()
    }
  }

  if (type === ColumnType.Number) {
    return (
      <Input
        type="number"
        value={displayValue}
        onChange={(e) =>
          onChange(e.target.value === '' ? '' : Number(e.target.value))
        }
        onKeyDown={handleKeyDown}
        disabled={disabled}
        className={cn(INPUT_CLASS, showStatusPlaceholder && statusClassName, showShimmer && 'cell-shimmer')}
      />
    )
  }

  if (type === ColumnType.Datetime) {
    const iso = value ? String(value) : ''
    const local =
      iso && !Number.isNaN(new Date(iso).getTime())
        ? new Date(iso).toISOString().slice(0, 16)
        : ''
    const datetimeDisplay = showStatusPlaceholder ? statusDisplay : local
    return (
      <Input
        type={showStatusPlaceholder ? 'text' : 'datetime-local'}
        value={datetimeDisplay}
        onChange={(e) => {
          const v = e.target.value
          onChange(v ? new Date(v).toISOString() : '')
        }}
        onKeyDown={handleKeyDown}
        disabled={disabled}
        className={cn(INPUT_CLASS, showStatusPlaceholder && statusClassName, showShimmer && 'cell-shimmer')}
      />
    )
  }

  if (inputType === StringInputType.Textarea) {
    return (
      <textarea
        value={displayValue}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        disabled={disabled}
        rows={2}
        className={cn(
          INPUT_CLASS,
          'resize-y overflow-hidden placeholder:text-muted-foreground',
          showStatusPlaceholder && statusClassName,
          showShimmer && 'cell-shimmer'
        )}
      />
    )
  }

  return (
    <Input
      type="text"
      value={displayValue}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={handleKeyDown}
      disabled={disabled}
      className={cn(INPUT_CLASS, showStatusPlaceholder && statusClassName, showShimmer && 'cell-shimmer')}
    />
  )
}
