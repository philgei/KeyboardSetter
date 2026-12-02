import { useEffect, useRef } from 'react'

export function Log({ logs, onClear }) {
  const ref = useRef(null)
  useEffect(() => { if (ref.current) ref.current.scrollTop = ref.current.scrollHeight }, [logs])
  return (
    <details className="log">
      <summary>Activity log ({logs.length}) <button className="btn tiny ghost" onClick={(e) => { e.preventDefault(); onClear() }}>Clear</button></summary>
      <pre ref={ref}>
        {logs.length ? logs.map((l, i) => <div key={i} className={l.kind}>[{l.t}] {l.msg}</div>) : '(nothing yet)'}
      </pre>
    </details>
  )
}
