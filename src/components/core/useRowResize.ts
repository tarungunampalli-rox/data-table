import { useCallback, useEffect, useRef, useState } from 'react'
import { DEFAULT_ROW_HEIGHT, MIN_ROW_HEIGHT, MAX_ROW_HEIGHT } from './dataTable.constants'

export function useRowResize(initialHeight = DEFAULT_ROW_HEIGHT): [
  number,
  (height: number) => void,
  boolean,
  (clientY: number) => void,
] {
  const [rowHeight, setRowHeight] = useState(initialHeight)
  const [resizing, setResizing] = useState(false)
  const startRef = useRef({ y: 0, height: 0 })

  const handleStart = useCallback((clientY: number) => {
    startRef.current = { y: clientY, height: rowHeight }
    setResizing(true)
  }, [rowHeight])

  useEffect(() => {
    if (!resizing) return
    const handleMove = (e: MouseEvent) => {
      const { y, height } = startRef.current
      setRowHeight(
        Math.min(MAX_ROW_HEIGHT, Math.max(MIN_ROW_HEIGHT, height + e.clientY - y))
      )
    }
    const handleUp = () => setResizing(false)
    document.addEventListener('mousemove', handleMove)
    document.addEventListener('mouseup', handleUp)
    document.body.style.cursor = 'row-resize'
    document.body.style.userSelect = 'none'
    return () => {
      document.removeEventListener('mousemove', handleMove)
      document.removeEventListener('mouseup', handleUp)
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }
  }, [resizing])

  return [rowHeight, setRowHeight, resizing, handleStart]
}
