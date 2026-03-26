import { s } from '../styles.js'

export function CaptureHint({ selected }) {
  const active = !!selected

  return (
    <div style={s.captureHint(active)}>
      {active ? (
        <>
          <span style={{ fontSize: '1rem' }}>⌨️</span>
          <span>
            <strong style={{ color: '#4ade80' }}>{selected}</strong> selected —
            press any key or combo to assign it
          </span>
        </>
      ) : (
        <>
          <span style={{ fontSize: '1rem', opacity: 0.4 }}>⌨️</span>
          <span>Click a button or knob control to select it, then press a key</span>
        </>
      )}
    </div>
  )
}
