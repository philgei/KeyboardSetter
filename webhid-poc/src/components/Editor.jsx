import { useEffect, useRef, useState } from 'react'
import { MEDIA, MOUSE, MOD, MAX_MACRO_STEPS, modLabel } from '../hid/protocol.js'
import { stepFromEvent, modifierOnlyStep, stepLabel, IS_MAC } from '../hid/keys.js'
import { actionLabel } from '../profile.js'

const TABS = [
  { id: 'key', label: 'Keys' },
  { id: 'media', label: 'Media' },
  { id: 'mouse', label: 'Mouse' },
  { id: 'none', label: 'Off' },
]

// Shortcuts that the browser or OS grabs before the page sees them.
// Offer them as presets so they can still be bound.
const PRESETS = [
  { label: 'Copy', steps: [{ mod: MOD.ctrl, code: 0x06 }] },
  { label: 'Paste', steps: [{ mod: MOD.ctrl, code: 0x19 }] },
  { label: 'Undo', steps: [{ mod: MOD.ctrl, code: 0x1d }] },
  { label: 'Redo', steps: [{ mod: MOD.ctrl, code: 0x1c }] },
  { label: 'New tab', steps: [{ mod: MOD.ctrl, code: 0x17 }] },
  { label: 'Close tab', steps: [{ mod: MOD.ctrl, code: 0x1a }] },
  { label: 'Alt+Tab', steps: [{ mod: MOD.alt, code: 0x2b }] },
  { label: 'Alt+F4', steps: [{ mod: MOD.alt, code: 0x3d }] },
  { label: 'Win+D', steps: [{ mod: MOD.gui, code: 0x07 }] },
  { label: 'Lock (Win+L)', steps: [{ mod: MOD.gui, code: 0x0f }] },
  { label: 'Screenshot (Win+Shift+S)', steps: [{ mod: MOD.gui | MOD.shift, code: 0x16 }] },
  { label: 'Mic mute (Ctrl+Shift+M)', steps: [{ mod: MOD.ctrl | MOD.shift, code: 0x10 }] },
]

const MOD_LIST = [['ctrl', MOD.ctrl], ['shift', MOD.shift], ['alt', MOD.alt], ['gui', MOD.gui]]

function KeyEditor({ action, onChange, recordingRef }) {
  const steps = action?.type === 'key' ? action.steps : []
  const [rec, setRec] = useState(false)
  const [macro, setMacro] = useState(steps.length > 1)
  // Keep the latest onChange in a ref so the recording effect does not restart
  // (and lose the macro buffer) every time the parent re-renders.
  const changeRef = useRef(onChange)
  changeRef.current = onChange

  useEffect(() => {
    const emit = (a) => changeRef.current(a)
    recordingRef.current = rec
    if (!rec) return
    let buf = macro ? [] : null
    const onDown = (e) => {
      e.preventDefault(); e.stopPropagation()
      if (e.code === 'Escape' && !e.ctrlKey && !e.altKey && !e.shiftKey && !e.metaKey && macro && buf.length) { setRec(false); return }
      const s = stepFromEvent(e)
      if (!s) return
      if (!macro) { emit({ type: 'key', steps: [s] }); setRec(false); return }
      buf = [...buf, s].slice(0, MAX_MACRO_STEPS)
      emit({ type: 'key', steps: buf })
      if (buf.length >= MAX_MACRO_STEPS) setRec(false)
    }
    // Bare modifier: bind on key-up if nothing else was pressed with it.
    let lastDown = null
    const onDownMod = (e) => { lastDown = e.code }
    const onUp = (e) => {
      if (lastDown !== e.code) return
      const s = modifierOnlyStep(e)
      if (!s) return
      if (!macro) { emit({ type: 'key', steps: [s] }); setRec(false) }
    }
    window.addEventListener('keydown', onDownMod, true)
    window.addEventListener('keydown', onDown, true)
    window.addEventListener('keyup', onUp, true)
    return () => {
      window.removeEventListener('keydown', onDownMod, true)
      window.removeEventListener('keydown', onDown, true)
      window.removeEventListener('keyup', onUp, true)
      recordingRef.current = false
    }
  }, [rec, macro, recordingRef])

  const toggleMod = (i, bit) => {
    const n = steps.map((s, j) => (j === i ? { ...s, mod: s.mod ^ bit } : s))
    onChange({ type: 'key', steps: n })
  }
  const removeStep = (i) => onChange({ type: 'key', steps: steps.filter((_, j) => j !== i) })

  return (
    <div className="stack">
      <div className="row">
        <button className={`btn ${rec ? 'rec' : 'primary'}`} onClick={() => setRec((r) => !r)} autoFocus>
          {rec ? (macro ? 'Recording… Esc to stop' : 'Press a key or combo…') : (steps.length ? 'Record again' : 'Record shortcut')}
        </button>
        <label className="check">
          <input type="checkbox" checked={macro} onChange={(e) => { setMacro(e.target.checked); setRec(false) }} />
          Sequence (up to {MAX_MACRO_STEPS} keys)
        </label>
      </div>

      {steps.length > 0 && (
        <ol className="steps">
          {steps.map((s, i) => (
            <li key={i}>
              <kbd>{stepLabel(s)}</kbd>
              <span className="mods">
                {MOD_LIST.map(([n, bit]) => (
                  <button key={n} className={`chip ${s.mod & bit ? 'on' : ''}`} onClick={() => toggleMod(i, bit)}
                    title="Toggle modifier">{modLabel(bit, IS_MAC)[0]}</button>
                ))}
              </span>
              <button className="btn tiny ghost" onClick={() => removeStep(i)} aria-label="Remove step">✕</button>
            </li>
          ))}
        </ol>
      )}
      {macro && steps.length > 1 && (
        <p className="muted small">The vendor firmware applies modifiers reliably only on the first key of a sequence.</p>
      )}

      <div>
        <div className="sub">Presets</div>
        <p className="muted small" style={{ marginBottom: 6 }}>For shortcuts the browser or OS catches before this page sees them.</p>
        <div className="pills">
          {PRESETS.map((p) => (
            <button key={p.label} className="pill" onClick={() => onChange({ type: 'key', steps: p.steps })}>{p.label}</button>
          ))}
        </div>
      </div>
    </div>
  )
}

function MediaEditor({ action, onChange }) {
  const groups = [...new Set(MEDIA.map((m) => m.group))]
  return groups.map((g) => (
    <div key={g}>
      <div className="sub">{g}</div>
      <div className="pills">
        {MEDIA.filter((m) => m.group === g).map((m) => (
          <button key={m.id} className={`pill ${action?.media === m.id ? 'on' : ''}`} onClick={() => onChange({ type: 'media', media: m.id })}>{m.label}</button>
        ))}
      </div>
    </div>
  ))
}

function MouseEditor({ action, onChange }) {
  const cur = action?.type === 'mouse' ? action : { mouse: null, mod: 0 }
  return (
    <div className="stack">
      <div className="pills">
        {MOUSE.map((m) => (
          <button key={m.id} className={`pill ${cur.mouse === m.id ? 'on' : ''}`} onClick={() => onChange({ type: 'mouse', mouse: m.id, mod: cur.mod })}>{m.label}</button>
        ))}
      </div>
      <div className="row">
        <span className="sub">With</span>
        {MOD_LIST.slice(0, 3).map(([n, bit]) => (
          <button key={n} className={`chip ${cur.mod & bit ? 'on' : ''}`} disabled={!cur.mouse}
            onClick={() => onChange({ type: 'mouse', mouse: cur.mouse, mod: cur.mod ^ bit })}>{modLabel(bit, IS_MAC)[0]}</button>
        ))}
        <span className="muted small">e.g. Ctrl + wheel = zoom</span>
      </div>
    </div>
  )
}

export function Editor({ control, layer, action, dirty, written, onChange, onRevert, recordingRef }) {
  const [tab, setTab] = useState(action?.type ?? 'key')
  return (
    <div className="editor">
      <div className="editor-head">
        <h2>{control.label} <small>· Layer {layer}</small></h2>
        <div className="current">
          <kbd className={action ? '' : 'empty'}>{actionLabel(action) ?? 'Not set'}</kbd>
          {dirty && <button className="btn tiny ghost" onClick={onRevert} title={`Back to ${actionLabel(written) ?? 'not set'}`}>Revert</button>}
        </div>
      </div>

      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} className={`tab ${tab === t.id ? 'active' : ''}`} onClick={() => setTab(t.id)}>{t.label}</button>
        ))}
      </div>

      <div className="tabbody">
        {tab === 'key' && <KeyEditor action={action} onChange={onChange} recordingRef={recordingRef} />}
        {tab === 'media' && <MediaEditor action={action} onChange={onChange} />}
        {tab === 'mouse' && <MouseEditor action={action} onChange={onChange} />}
        {tab === 'none' && (
          <div className="stack">
            <p className="muted">The control sends nothing.</p>
            <button className="btn" onClick={() => onChange({ type: 'none' })}>Disable {control.label}</button>
          </div>
        )}
      </div>
    </div>
  )
}
