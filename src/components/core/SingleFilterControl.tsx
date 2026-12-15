import { format } from 'date-fns'
import { CalendarIcon } from 'lucide-react'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { cn } from '@/lib/utils'
import type { Column } from './dataTable.types'
import { ColumnType } from './dataTable.types'
import {
  BooleanFilterValue,
  DATETIME_OP_ALL,
  DatetimeFilterOp,
  FILTER_DROPDOWN_Z,
  NUMBER_OPS,
  NumberFilterOp,
} from './dataTable.constants'
import {
  formatDatetimeFilterValue,
  formatNumberFilterValue,
  parseDatetimeFilterValue,
  parseNumberFilterValue,
} from './dataTable.utils'

const selectClass =
  'h-8 w-[72px] shrink-0 rounded-md border border-input bg-background px-2 text-xs focus:outline-none focus:ring-2 focus:ring-ring'

export interface SingleFilterControlProps {
  column: Column
  value: string
  onChange: (value: string) => void
}

export function SingleFilterControl({
  column,
  value,
  onChange,
}: SingleFilterControlProps) {
  switch (column.type) {
    case ColumnType.Boolean:
      return (
        <Select
          value={!value ? BooleanFilterValue.All : String(value)}
          onValueChange={(v) =>
            onChange(v === BooleanFilterValue.All ? '' : v)
          }
        >
          <SelectTrigger className="h-8 border-muted bg-background text-xs">
            <SelectValue placeholder="All" />
          </SelectTrigger>
          <SelectContent className={FILTER_DROPDOWN_Z}>
            <SelectItem value={BooleanFilterValue.All}>All</SelectItem>
            <SelectItem value={BooleanFilterValue.True}>true</SelectItem>
            <SelectItem value={BooleanFilterValue.False}>false</SelectItem>
          </SelectContent>
        </Select>
      )

    case ColumnType.Number: {
      const { op: parsedOp, num } = parseNumberFilterValue(value)
      const op = NUMBER_OPS.includes(parsedOp as NumberFilterOp)
        ? (parsedOp as NumberFilterOp)
        : NumberFilterOp.Equals
      return (
        <div className="flex gap-1">
          <select
            value={op}
            onChange={(e) =>
              onChange(
                formatNumberFilterValue(e.target.value as NumberFilterOp, num)
              )
            }
            className={selectClass}
          >
            <option value={NumberFilterOp.Equals}>=</option>
            <option value={NumberFilterOp.Gt}>&gt;</option>
            <option value={NumberFilterOp.Gte}>≥</option>
            <option value={NumberFilterOp.Lt}>&lt;</option>
            <option value={NumberFilterOp.Lte}>≤</option>
          </select>
          <Input
            type="number"
            placeholder="Value"
            value={num}
            onChange={(e) =>
              onChange(formatNumberFilterValue(op, e.target.value))
            }
            className="h-8 min-w-0 flex-1 border-muted bg-background text-sm"
          />
        </div>
      )
    }

    case ColumnType.Datetime: {
      const { op, date } = parseDatetimeFilterValue(value)
      const dateObj = date ? new Date(date + 'T12:00:00') : undefined
      const selectOp =
        op === DATETIME_OP_ALL ? DatetimeFilterOp.Equals : (op as DatetimeFilterOp)
      return (
        <div className="flex gap-1">
          <select
            value={selectOp}
            onChange={(e) =>
              onChange(
                formatDatetimeFilterValue(
                  e.target.value as DatetimeFilterOp,
                  date
                )
              )
            }
            className={selectClass}
          >
            <option value={DatetimeFilterOp.Equals}>Equals</option>
            <option value={DatetimeFilterOp.Before}>Before</option>
            <option value={DatetimeFilterOp.After}>After</option>
          </select>
          <Popover modal={false}>
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="outline"
                className={cn(
                  'h-8 min-w-0 flex-1 justify-start overflow-hidden border-muted bg-background text-left font-normal text-sm',
                  !date && 'text-muted-foreground'
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4 shrink-0" />
                <span className="min-w-0 truncate">
                  {date ? format(dateObj!, 'PPP') : 'Pick date'}
                </span>
              </Button>
            </PopoverTrigger>
            <PopoverContent
              className={`${FILTER_DROPDOWN_Z} w-auto p-0`}
              align="start"
            >
              <Calendar
                mode="single"
                selected={dateObj}
                onSelect={(d) =>
                  onChange(
                    formatDatetimeFilterValue(
                      op as DatetimeFilterOp,
                      d ? format(d, 'yyyy-MM-dd') : ''
                    )
                  )
                }
                initialFocus
              />
            </PopoverContent>
          </Popover>
        </div>
      )
    }

    case ColumnType.String:
    default:
      return (
        <Input
          type="search"
          placeholder="Contains"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-8 border-muted bg-background text-sm"
        />
      )
  }
}
