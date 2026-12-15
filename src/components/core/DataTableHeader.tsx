import { ArrowDown, ArrowUp, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  TableCell,
  TableHead,
  TableHeader as TableHeaderEl,
  TableRow,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'
import type { Column } from './dataTable.types'
import { DataTableFilter } from './DataTableFilter'
import {
  HEADER_HEIGHT,
  FILTER_HEIGHT,
  ACTIONS_COLUMN_WIDTH,
  RESIZE_HANDLE_WIDTH,
  STICKY_Z_INDEX,
} from './dataTable.constants'

export interface DataTableHeaderProps {
  columns: Column[]
  filters: Record<string, string[]>
  sortId: string | null
  sortDir: 'asc' | 'desc'
  resizingColumnId: string | null
  resizingRow: boolean
  getColumnWidth: (id: string) => number
  onFilterChange: (columnId: string, values: string[]) => void
  onSort: (columnId: string) => void
  onColumnResizeStart: (columnId: string, clientX: number, currentWidth: number) => void
  onRowResizeStart: (clientY: number) => void
  onRemoveColumn?: (columnId: string) => void
  onRemoveRow?: boolean
}

export function DataTableHeader({
  columns,
  filters,
  sortId,
  sortDir,
  resizingColumnId,
  resizingRow,
  getColumnWidth,
  onFilterChange,
  onSort,
  onColumnResizeStart,
  onRowResizeStart,
  onRemoveColumn,
  onRemoveRow,
}: DataTableHeaderProps) {
  const stickyHeadStyle = (top: number) => ({
    position: 'sticky' as const,
    top,
    zIndex: STICKY_Z_INDEX,
  })

  const headCellStyle = (w: number, top: number) => ({
    width: w,
    minWidth: w,
    maxWidth: w,
    ...stickyHeadStyle(top),
  })

  return (
    <TableHeaderEl>
      <TableRow className="hover:bg-transparent">
        {columns.map((col) => {
          const w = getColumnWidth(col.id)
          return (
            <TableHead
              key={col.id}
              className="relative border-b border-border bg-muted px-2 py-1.5 m-0 font-semibold shadow-[0_1px_0_0_var(--color-border)]"
              style={{ height: HEADER_HEIGHT, ...headCellStyle(w, 0) }}
            >
              <div className="flex h-full min-h-0 w-full min-w-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => onSort(col.id)}
                  className="flex h-full w-full min-w-0 flex-1 items-center gap-1 rounded-none p-0 text-left transition-colors hover:bg-muted"
                >
                  <span className="truncate">{col.label ?? col.id}</span>
                  {sortId === col.id &&
                    (sortDir === 'asc' ? (
                      <ArrowUp className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    ) : (
                      <ArrowDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    ))}
                </button>
                {onRemoveColumn && (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="h-7 w-7 shrink-0 text-muted-foreground hover:text-destructive"
                    onClick={() => onRemoveColumn(col.id)}
                    aria-label={`Remove ${col.id}`}
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
              <div
                role="separator"
                aria-orientation="vertical"
                aria-label={`Resize ${col.label ?? col.id} column`}
                className={cn(
                  'absolute right-0 top-0 bottom-0 w-[6px] cursor-col-resize touch-none select-none',
                  'hover:bg-primary/20 active:bg-primary/30',
                  resizingColumnId === col.id && 'bg-primary/30'
                )}
                style={{ marginRight: -RESIZE_HANDLE_WIDTH / 2 }}
                onMouseDown={(e) => {
                  e.preventDefault()
                  onColumnResizeStart(col.id, e.clientX, getColumnWidth(col.id))
                }}
              />
            </TableHead>
          )
        })}
        {onRemoveRow && (
          <TableHead
            className="border-b border-border bg-muted px-2 py-1.5 m-0 shadow-[0_1px_0_0_var(--color-border)]"
            style={{ height: HEADER_HEIGHT, ...headCellStyle(ACTIONS_COLUMN_WIDTH, 0) }}
          />
        )}
      </TableRow>

      <TableRow className="hover:bg-transparent">
        {columns.map((col) => {
          const w = getColumnWidth(col.id)
          return (
            <TableHead
              key={col.id}
              className="border-b border-border bg-muted/80 px-2 py-1.5 m-0 shadow-[0_1px_0_0_var(--color-border)]"
              style={{ height: FILTER_HEIGHT, ...headCellStyle(w, HEADER_HEIGHT) }}
            >
              <DataTableFilter
                column={col}
                values={filters[col.id] ?? []}
                onChange={(values) => onFilterChange(col.id, values)}
              />
            </TableHead>
          )
        })}
        {onRemoveRow && (
          <TableHead
            className="border-b border-border bg-muted/80 px-2 py-1.5 m-0 shadow-[0_1px_0_0_var(--color-border)]"
            style={{ height: FILTER_HEIGHT, ...headCellStyle(ACTIONS_COLUMN_WIDTH, HEADER_HEIGHT) }}
          />
        )}
      </TableRow>

      <TableRow className="hover:bg-transparent">
        <TableCell
          colSpan={columns.length + (onRemoveRow ? 1 : 0)}
          className="h-2 border-b-0 bg-muted/60 p-0 align-middle shadow-[0_1px_0_0_var(--color-border)]"
          style={{
            ...stickyHeadStyle(HEADER_HEIGHT + FILTER_HEIGHT),
          }}
        >
          <div
            role="separator"
            aria-orientation="horizontal"
            aria-label="Resize row height"
            className={cn(
              'h-2 w-full cursor-row-resize touch-none select-none',
              'hover:bg-primary/20 active:bg-primary/30',
              resizingRow && 'bg-primary/30'
            )}
            onMouseDown={(e) => {
              e.preventDefault()
              onRowResizeStart(e.clientY)
            }}
          />
        </TableCell>
      </TableRow>
    </TableHeaderEl>
  )
}
