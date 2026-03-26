import { useEffect, useRef } from 'react'
import { s } from '../styles.js'

export function LogPanel({ logs, onClear }) {
  const preRef = useRef(null)

  // Auto-scroll to bottom whenever logs change
  useEffect(() => {
    if (preRef.current) {
      preRef.current.scrollTop = preRef.current.scrollHeight
    }
  }, [logs])

  return (
    <div style={s.logWrap}>
      <div style={s.logBar}>
        <span>📋 Activity log</span>
        <button style={s.clearBtn} onClick={onClear}>Clear</button>
      </div>
      <pre ref={preRef} style={s.logPre}>
        {logs.length === 0
          ? '(no activity yet)'
          : logs.join('\n')}
      </pre>
    </div>
  )
}
