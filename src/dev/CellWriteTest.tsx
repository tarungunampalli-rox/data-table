import { useState, useRef, useCallback, useEffect } from 'react'
import { DataTableCell, ColumnType } from '@/components/core'
import type { DataTableCellProps } from '@/components/core/DataTableCell'
import type { CellValue } from '@/components/core'

const API = '/api'

type WriteStatus = 'idle' | 'saving' | 'saved' | 'error'

export interface DataTableCellWriteTestProps extends Omit<DataTableCellProps, 'onChange'> {
  rowId: number
  columnId: string
  onChange?: (value: CellValue) => void
  onSaved?: () => void
}

/**
 * Wraps DataTableCell and persists changes via PATCH /api/rows/:rowId/cells/:columnId.
 * Shows saving/saved/error status below the cell. Use for testing the cell write endpoint.
 */
export function DataTableCellWriteTest({
  rowId,
  columnId,
  value,
  onChange: parentOnChange,
  onSaved,
  ...rest
}: DataTableCellWriteTestProps) {
  const [localValue, setLocalValue] = useState<CellValue>(value)
  const [writeStatus, setWriteStatus] = useState<WriteStatus>('idle')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const patchCell = useCallback(
    async (newValue: CellValue) => {
      setWriteStatus('saving')
      setErrorMessage(null)
      try {
        const res = await fetch(`${API}/rows/${rowId}/cells/${columnId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ value: newValue == null ? '' : String(newValue) }),
        })
        const data = await res.json().catch(() => ({}))
        if (!res.ok) {
          setWriteStatus('error')
          setErrorMessage(data.message ?? data.error ?? `HTTP ${res.status}`)
          return
        }
        setWriteStatus('saved')
        parentOnChange?.(newValue)
        onSaved?.()
      } catch (err) {
        setWriteStatus('error')
        setErrorMessage(err instanceof Error ? err.message : 'Request failed')
      }
    },
    [rowId, columnId, parentOnChange, onSaved]
  )

  const handleChange = useCallback(
    (newValue: CellValue) => {
      setLocalValue(newValue)
      if (debounceRef.current) clearTimeout(debounceRef.current)
      debounceRef.current = setTimeout(() => patchCell(newValue), 600)
    },
    [patchCell]
  )

  useEffect(() => {
    setLocalValue(value)
  }, [value])

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [])

  return (
    <div className="flex flex-col gap-0.5">
      <DataTableCell
        {...rest}
        value={localValue}
        onChange={handleChange}
      />
      {writeStatus !== 'idle' && (
        <div
          className="px-2 text-xs"
          role="status"
          aria-live="polite"
        >
          {writeStatus === 'saving' && <span className="text-muted-foreground">Saving…</span>}
          {writeStatus === 'saved' && <span className="text-green-600">Saved</span>}
          {writeStatus === 'error' && (
            <span className="text-destructive">{errorMessage ?? 'Error'}</span>
          )}
        </div>
      )}
    </div>
  )
}

/** Minimal harness: fetches first row and renders an editable field + Save to hit PATCH. Uses DataTableCell for display when read-only. */
export function CellWriteTestHarness() {
  const [rows, setRows] = useState<Array<{ id: number; email?: { value: string; state: string | null } }>>([])
  const [loading, setLoading] = useState(true)
  const [editValue, setEditValue] = useState('')
  const [writeStatus, setWriteStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const fetchRows = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch(`${API}/rows`)
      const data = await res.json()
      setRows(data.rows ?? [])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchRows()
  }, [fetchRows])

  const row = rows[0]
  const cellStatus = row?.email?.state ?? null
  const canEdit = cellStatus !== 'QUEUED' && cellStatus !== 'RUNNING'

  useEffect(() => {
    if (row?.email?.value !== undefined) setEditValue(row.email.value)
  }, [row?.email?.value])

  const handleSave = useCallback(async () => {
    if (!row || !canEdit) return
    setWriteStatus('saving')
    setErrorMsg(null)
    try {
      const res = await fetch(`${API}/rows/${row.id}/cells/email`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ value: editValue }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setWriteStatus('error')
        setErrorMsg(data.message ?? data.error ?? `HTTP ${res.status}`)
        return
      }
      setWriteStatus('saved')
      fetchRows()
    } catch (err) {
      setWriteStatus('error')
      setErrorMsg(err instanceof Error ? err.message : 'Request failed')
    }
  }, [row, canEdit, editValue, fetchRows])

  if (loading || !row) {
    return (
      <div className="rounded-md border border-border bg-muted/30 px-3 py-2 text-sm text-muted-foreground">
        {loading ? 'Loading…' : 'No rows to test. Start the server and ensure data exists.'}
      </div>
    )
  }

  const column = { id: 'email' as const, label: 'Email', type: ColumnType.String }

  return (
    <div className="flex flex-col gap-2 rounded-md border border-border bg-card p-3">
      <p className="text-xs font-medium text-muted-foreground">
        Write endpoint test · Row id: {row.id} · State: {cellStatus ?? 'none'}
      </p>
      <div className="flex min-w-[200px] flex-wrap items-center gap-2">
        {canEdit ? (
          <>
            <input
              type="text"
              value={editValue}
              onChange={(e) => setEditValue(e.target.value)}
              className="rounded border border-input bg-background px-2 py-1.5 text-sm"
              placeholder="Email"
            />
            <button
              type="button"
              onClick={handleSave}
              className="rounded bg-primary px-2 py-1.5 text-sm text-primary-foreground hover:opacity-90"
            >
              Save
            </button>
          </>
        ) : (
          <DataTableCell
            column={column}
            value={row.email?.value ?? ''}
            cellStatus={cellStatus ?? undefined}
            onChange={() => {}}
            disabled
          />
        )}
      </div>
      {writeStatus !== 'idle' && (
        <p className="text-xs" role="status">
          {writeStatus === 'saving' && 'Saving…'}
          {writeStatus === 'saved' && <span className="text-green-600">Saved</span>}
          {writeStatus === 'error' && <span className="text-destructive">{errorMsg}</span>}
        </p>
      )}
    </div>
  )
}
