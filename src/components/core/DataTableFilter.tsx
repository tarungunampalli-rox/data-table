import { useState, type MouseEvent } from 'react'
import { Plus, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import type { Column } from './dataTable.types'
import { formatFilterLabel } from './dataTable.utils'
import { SingleFilterControl } from './SingleFilterControl'

export interface DataTableFilterProps {
  column: Column
  values: string[]
  onChange: (values: string[]) => void
}

export function DataTableFilter({
  column,
  values,
  onChange,
}: DataTableFilterProps) {
  const [open, setOpen] = useState(false)
  const [editingIndex, setEditingIndex] = useState<number | null>(null)
  const [draft, setDraft] = useState('')

  const openForAdd = () => {
    setDraft('')
    setEditingIndex(null)
    setOpen(true)
  }

  const openForEdit = (index: number) => {
    setDraft(values[index] ?? '')
    setEditingIndex(index)
    setOpen(true)
  }

  const handleSubmit = () => {
    const trimmed = draft.trim()
    if (editingIndex !== null) {
      const next = [...values]
      if (trimmed) {
        next[editingIndex] = trimmed
        onChange(next)
      } else {
        onChange(next.filter((_, i) => i !== editingIndex))
      }
    } else if (trimmed) {
      onChange([...values, trimmed])
    }
    setOpen(false)
  }

  const removeFilter = (index: number, e: MouseEvent) => {
    e.stopPropagation()
    onChange(values.filter((_, i) => i !== index))
  }

  return (
    <div className="flex max-h-24 min-w-0 flex-col gap-1 overflow-y-auto">
      {values.map((value, index) => (
        <div
          key={index}
          className="flex min-w-0 cursor-pointer items-center gap-1 rounded-md border border-border bg-background px-2 py-1 text-xs transition-colors hover:bg-muted/80"
          onClick={() => openForEdit(index)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              openForEdit(index)
            }
          }}
        >
          <span className="min-w-0 flex-1 truncate">
            {formatFilterLabel(column, value)}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="h-5 w-5 shrink-0 text-muted-foreground hover:text-destructive"
            aria-label="Remove filter"
            onClick={(e) => removeFilter(index, e)}
          >
            <X className="h-3 w-3" />
          </Button>
        </div>
      ))}
      <Popover modal={false} open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-7 w-full justify-center gap-1 text-xs"
            onClick={openForAdd}
          >
            <Plus className="h-3.5 w-3.5" />
            Add filter
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="z-[200] w-auto min-w-[240px] p-3"
          align="start"
          onOpenAutoFocus={(e) => e.preventDefault()}
        >
          <div className="flex flex-col gap-3">
            <div className="min-w-0">
              <SingleFilterControl
                column={column}
                value={draft}
                onChange={setDraft}
              />
            </div>
            <Button type="button" size="sm" onClick={handleSubmit}>
              Submit
            </Button>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  )
}
