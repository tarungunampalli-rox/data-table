export type CellValue = string | number | boolean

export type CellStatus = 'QUEUED' | 'RUNNING' | 'FINISHED' | 'FAILED'

export enum StringInputType {
  Input = 'input',
  Textarea = 'textarea',
}

export enum ColumnType {
  String = 'string',
  Number = 'number',
  Boolean = 'boolean',
  Datetime = 'datetime',
}

export interface Column {
  id: string
  label?: string
  type: ColumnType
  inputType?: StringInputType
}

export type Row = Record<string, CellValue> & {
  cells?: Record<string, CellStatus>
}

export type OnCellChange = (rowIndex: number, columnId: string, value: CellValue) => void

export interface DataTableProps {
  columns: Column[]
  data: Row[]
  onCellChange?: OnCellChange
  onRemoveRow?: (rowIndex: number) => void
  onRemoveColumn?: (columnId: string) => void
}

export interface RowWithIndex {
  row: Row
  dataIndex: number
}
