import { useCallback, useMemo, useRef, useState } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import { Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table'
import type { DataTableProps, RowWithIndex } from './dataTable.types'
import { DEFAULT_ROW_HEIGHT, ACTIONS_COLUMN_WIDTH } from './dataTable.constants'
import { filterRow, sortRows } from './dataTable.utils'
import { useColumnResize } from './useColumnResize'
import { useRowResize } from './useRowResize'
import { DataTableToolbar } from './DataTableToolbar'
import { DataTableHeader } from './DataTableHeader'
import { DataTableRow } from './DataTableRow'

export default function DataTable({
  columns,
  data,
  onCellChange,
  onCellSubmit,
  onRemoveRow,
  onRemoveColumn,
}: DataTableProps) {
  const [filters, setFilters] = useState<Record<string, string[]>>({})
  const [sort, setSort] = useState<{ id: string; dir: 'asc' | 'desc' } | null>(
    null
  )
  const sortId = sort?.id ?? null
  const sortDir = sort?.dir ?? 'asc'
  const scrollRef = useRef<HTMLDivElement>(null)

  const [, getColumnWidth, resizingColumnId, handleColResizeStart] =
    useColumnResize()
  const [rowHeight, , resizingRow, handleRowResizeStart] =
    useRowResize(DEFAULT_ROW_HEIGHT)

  const setColumnFilters = useCallback((columnId: string, values: string[]) => {
    setFilters((f) => ({ ...f, [columnId]: values }))
  }, [])

  const clearFilters = useCallback(() => {
    setFilters({})
  }, [])

  const hasActiveFilters = useMemo(
    () =>
      Object.values(filters).some((arr) =>
        arr.some((v) => String(v ?? '').trim() !== '')
      ),
    [filters]
  )

  const toggleSort = useCallback((columnId: string) => {
    setSort((prev) => {
      if (prev?.id !== columnId) return { id: columnId, dir: 'asc' as const }
      if (prev.dir === 'asc') return { id: columnId, dir: 'desc' as const }
      return null
    })
  }, [])

  const rowsWithIndex = useMemo<RowWithIndex[]>(
    () => data.map((row, dataIndex) => ({ row, dataIndex })),
    [data]
  )

  const filtered = useMemo(
    () => rowsWithIndex.filter(({ row }) => filterRow(row, columns, filters)),
    [rowsWithIndex, columns, filters]
  )

  const sorted = useMemo(
    () =>
      sortId ? sortRows(filtered, columns, sortId, sortDir) : filtered,
    [filtered, columns, sortId, sortDir]
  )

  const rowVirtualizer = useVirtualizer({
    count: sorted.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => rowHeight,
    overscan: 10,
  })

  const virtualRows = rowVirtualizer.getVirtualItems()
  const tableWidth =
    columns.reduce((sum, col) => sum + getColumnWidth(col.id), 0) +
    (onRemoveRow ? ACTIONS_COLUMN_WIDTH : 0)
  const actionsColStyle = {
    width: ACTIONS_COLUMN_WIDTH,
    minWidth: ACTIONS_COLUMN_WIDTH,
    maxWidth: ACTIONS_COLUMN_WIDTH,
  }

  return (
    <div className="flex h-full flex-col rounded-xl border border-border bg-card shadow-sm">
      <DataTableToolbar
        hasActiveFilters={hasActiveFilters}
        onClearFilters={clearFilters}
      />
      <div ref={scrollRef} className="min-h-0 flex-1 overflow-auto">
        <Table style={{ width: tableWidth, minWidth: tableWidth, tableLayout: 'fixed' }}>
          <colgroup>
            {columns.map((col) => {
              const w = getColumnWidth(col.id)
              return (
                <col
                  key={col.id}
                  style={{ width: w, minWidth: w, maxWidth: w }}
                />
              )
            })}
            {onRemoveRow && <col style={actionsColStyle} />}
          </colgroup>
          <DataTableHeader
            columns={columns}
            filters={filters}
            sortId={sortId}
            sortDir={sortDir}
            resizingColumnId={resizingColumnId}
            resizingRow={resizingRow}
            getColumnWidth={getColumnWidth}
            onFilterChange={setColumnFilters}
            onSort={toggleSort}
            onColumnResizeStart={handleColResizeStart}
            onRowResizeStart={handleRowResizeStart}
            onRemoveColumn={onRemoveColumn}
            onRemoveRow={!!onRemoveRow}
          />
          <TableBody
            style={{
              height: rowVirtualizer.getTotalSize(),
              position: 'relative',
            }}
          >
            {virtualRows.map((virtualRow) => {
              const { row, dataIndex } = sorted[virtualRow.index]
              return (
                <TableRow
                  key={dataIndex}
                  className="absolute left-0 top-0 w-full border-b transition-colors"
                  style={{
                    height: rowHeight,
                    transform: `translateY(${virtualRow.start}px)`,
                  }}
                >
                  <DataTableRow
                    row={row}
                    dataIndex={dataIndex}
                    columns={columns}
                    rowHeight={rowHeight}
                    onCellChange={onCellChange}
                    onCellSubmit={onCellSubmit}
                    getColumnWidth={getColumnWidth}
                  />
                  {onRemoveRow && (
                    <TableCell className="p-0 m-0" style={actionsColStyle}>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                        onClick={() => onRemoveRow(dataIndex)}
                        aria-label="Remove row"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  )}
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
