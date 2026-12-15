import { useCallback, useEffect, useRef, useState } from 'react'
import { DEFAULT_COLUMN_WIDTH, MIN_COLUMN_WIDTH, MAX_COLUMN_WIDTH } from './dataTable.constants'

export function useColumnResize(): [
  Record<string, number>,
  (id: string) => number,
  string | null,
  (columnId: string, clientX: number, currentWidth: number) => void,
] {
  const [columnWidths, setColumnWidths] = useState<Record<string, number>>({})
  const [resizingColumnId, setResizingColumnId] = useState<string | null>(null)
  const startRef = useRef({ x: 0, width: 0 })

  const getColumnWidth = useCallback(
    (id: string) => columnWidths[id] ?? DEFAULT_COLUMN_WIDTH,
    [columnWidths]
  )

  const handleStart = useCallback(
    (columnId: string, clientX: number, currentWidth: number) => {
      startRef.current = { x: clientX, width: currentWidth }
      setResizingColumnId(columnId)
    },
    []
  )

  useEffect(() => {
    if (!resizingColumnId) return
    const handleMove = (e: MouseEvent) => {
      const { x, width } = startRef.current
      setColumnWidths((prev) => ({
        ...prev,
        [resizingColumnId]: Math.min(
          MAX_COLUMN_WIDTH,
          Math.max(MIN_COLUMN_WIDTH, width + e.clientX - x)
        ),
      }))
    }
    const handleUp = () => setResizingColumnId(null)
    document.addEventListener('mousemove', handleMove)
    document.addEventListener('mouseup', handleUp)
    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'
    return () => {
      document.removeEventListener('mousemove', handleMove)
      document.removeEventListener('mouseup', handleUp)
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }
  }, [resizingColumnId])

  return [columnWidths, getColumnWidth, resizingColumnId, handleStart]
}
