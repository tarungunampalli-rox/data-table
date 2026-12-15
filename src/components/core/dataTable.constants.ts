export const DEFAULT_ROW_HEIGHT = 44
export const HEADER_HEIGHT = 44
export const FILTER_HEIGHT = 40
export const DEFAULT_COLUMN_WIDTH = 160
export const ACTIONS_COLUMN_WIDTH = 48
export const MIN_COLUMN_WIDTH = 100
export const MAX_COLUMN_WIDTH = 500
export const MIN_ROW_HEIGHT = 28
export const MAX_ROW_HEIGHT = 200
export const RESIZE_HANDLE_WIDTH = 6

export const STICKY_Z_INDEX = 20

export enum BooleanFilterValue {
  All = 'all',
  True = 'true',
  False = 'false',
}

export enum NumberFilterOp {
  Equals = 'equals',
  Gt = 'gt',
  Gte = 'gte',
  Lt = 'lt',
  Lte = 'lte',
}

export const NUMBER_OPS: readonly NumberFilterOp[] = [
  NumberFilterOp.Equals,
  NumberFilterOp.Gt,
  NumberFilterOp.Gte,
  NumberFilterOp.Lt,
  NumberFilterOp.Lte,
]
export const NUMBER_OP_LABELS: Record<NumberFilterOp, string> = {
  [NumberFilterOp.Equals]: '=',
  [NumberFilterOp.Gt]: '>',
  [NumberFilterOp.Gte]: '≥',
  [NumberFilterOp.Lt]: '<',
  [NumberFilterOp.Lte]: '≤',
}

export enum DatetimeFilterOp {
  All = 'all',
  Equals = 'equals',
  Before = 'before',
  After = 'after',
}

export const DATETIME_OP_ALL = DatetimeFilterOp.All
export const FILTER_DROPDOWN_Z = 'z-[250]'
