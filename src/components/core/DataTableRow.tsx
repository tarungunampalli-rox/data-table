import React from 'react'
import { TableCell } from '@/components/ui/table'
import { DataTableCell } from './DataTableCell'
import type { Column, OnCellChange, Row } from './dataTable.types'

export interface DataTableRowProps {
  row: Row
  dataIndex: number
  columns: Column[]
  rowHeight: number
  onCellChange: OnCellChange | undefined
  getColumnWidth: (columnId: string) => number
}

export const DataTableRow = React.memo(function DataTableRow({
  row,
  dataIndex,
  columns,
  rowHeight,
  onCellChange,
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
              onChange={(value) => onCellChange?.(dataIndex, col.id, value)}
              disabled={false}
            />
            </div>
          </TableCell>
        )
      })}
    </>
  )
})
