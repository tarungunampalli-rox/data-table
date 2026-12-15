import React from 'react'
import { TableCell } from '@/components/ui/table'
import { DataTableCell } from './DataTableCell'
import type { Column, OnCellChange, OnCellSubmit, Row } from './dataTable.types'

export interface DataTableRowProps {
  row: Row
  dataIndex: number
  columns: Column[]
  rowHeight: number
  onCellChange: OnCellChange | undefined
  onCellSubmit: OnCellSubmit | undefined
  getColumnWidth: (columnId: string) => number
}

export const DataTableRow = React.memo(function DataTableRow({
  row,
  dataIndex,
  columns,
  rowHeight,
  onCellChange,
  onCellSubmit,
  getColumnWidth,
}: DataTableRowProps) {
  return (
    <>
      {columns.map((col) => {
        const w = getColumnWidth(col.id)
        return (
          <TableCell
            key={col.id}
            className="min-w-0 overflow-hidden p-0 m-0 align-top whitespace-normal"
            style={{
              width: w,
              minWidth: w,
              maxWidth: w,
              height: rowHeight,
            }}
          >
            <div className="h-full w-full min-h-0 min-w-0">
              <DataTableCell
                column={col}
                value={row[col.id]}
                cellStatus={row.cells?.[col.id]}
                hasLocalEdit={row.cellsWithLocalEdit?.[col.id]}
                onChange={(value) => row.id != null && onCellChange?.(row.id, col.id, value)}
                onSubmit={() => row.id != null && onCellSubmit?.(row.id, col.id)}
                disabled={false}
              />
            </div>
          </TableCell>
        )
      })}
    </>
  )
})
