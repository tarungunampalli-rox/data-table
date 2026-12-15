import { FilterX } from 'lucide-react'
import { Button } from '@/components/ui/button'

export interface DataTableToolbarProps {
  hasActiveFilters?: boolean
  onClearFilters?: () => void
}

export function DataTableToolbar({
  hasActiveFilters,
  onClearFilters,
}: DataTableToolbarProps) {
  return (
    <div className="flex flex-shrink-0 items-center gap-2 border-b border-border bg-muted/30 px-4 py-3">
      {hasActiveFilters && onClearFilters && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onClearFilters}
          className="text-muted-foreground hover:text-foreground"
        >
          <FilterX className="h-4 w-4" />
          Clear filters
        </Button>
      )}
    </div>
  )
}
