import { useQuery } from '@tanstack/react-query'
import { Zap } from 'lucide-react'
import { DataTable } from '@/components/core'
import { CellWriteTestHarness } from '@/dev'
import { Button } from '@/components/ui/button'
import type { Column, Row } from '@/components/core'
import { ColumnType } from '@/components/core'
import type { PersonRow, CellStatus } from '@/types/personRow'

const columns: Column[] = [
  { id: 'firstName', label: 'First name', type: ColumnType.String },
  { id: 'lastName', label: 'Last name', type: ColumnType.String },
  { id: 'email', label: 'Email', type: ColumnType.String },
  { id: 'workEmail', label: 'Work email', type: ColumnType.String },
  { id: 'companyName', label: 'Company', type: ColumnType.String },
  { id: 'createdAt', label: 'Created', type: ColumnType.Datetime },
  { id: 'lastModifiedAt', label: 'Last modified', type: ColumnType.Datetime },
]

async function fetchRows(): Promise<PersonRow[]> {
  const res = await fetch('/api/rows?count=50')
  if (!res.ok) throw new Error('Failed to fetch rows')
  const json = await res.json()
  return json.rows
}

function mapPersonRowToTableRow(row: PersonRow): Row {
  const cells: Record<string, CellStatus> = {}
  const fields = ['firstName', 'lastName', 'email', 'workEmail', 'companyName'] as const
  const data: Record<string, string> = {
    createdAt: row.createdAt,
    lastModifiedAt: row.lastModifiedAt,
  }
  for (const key of fields) {
    const f = row[key]
    data[key] = f.value
    if (f.state) cells[key] = f.state
  }
  return { ...data, cells } as Row
}

export default function App() {
  const { data: rows = [], isLoading, isError, error, refetch } = useQuery({
    queryKey: ['rows'],
    queryFn: fetchRows,
  })

  const tableData: Row[] = rows.map(mapPersonRowToTableRow)

  return (
    <div className="flex h-full flex-col bg-gradient-to-br from-slate-50 via-white to-slate-100">
      <header className="flex shrink-0 flex-col gap-3 border-b border-border/60 bg-white/80 px-6 py-5 backdrop-blur-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
              <Zap className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-foreground">
                Data Table
              </h1>
              <p className="text-sm text-muted-foreground">
                Polling /api/rows every 5s · Filter · Sort
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {isError && (
              <span className="text-sm text-destructive">
                {(error as Error).message}
              </span>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              disabled={isLoading}
              className="shrink-0"
            >
              {isLoading ? 'Loading…' : 'Refetch'}
            </Button>
          </div>
        </div>
        <CellWriteTestHarness />
      </header>
      <main className="min-h-0 flex-1 p-4 md:p-6">
        <div className="mx-auto h-full max-w-[1400px]">
          {isLoading && tableData.length === 0 ? (
            <div className="flex h-64 items-center justify-center text-muted-foreground">
              Loading rows…
            </div>
          ) : (
            <DataTable columns={columns} data={tableData} />
          )}
        </div>
      </main>
    </div>
  )
}
