import { useState, useCallback, useEffect } from 'react'
import { connectDevice, assignAll, captureKeyCombo } from './hid/macropad.js'
import { s } from './styles.js'

import { TopBar, Footer } from './components/TopBar.jsx'
import { DeviceChassis }  from './components/DeviceChassis.jsx'
import { CaptureHint }   from './components/CaptureHint.jsx'
import { MediaPicker }   from './components/MediaPicker.jsx'
import { SaveBar }       from './components/SaveBar.jsx'
import { LogPanel }      from './components/LogPanel.jsx'

// ─── localStorage helpers ─────────────────────────────────────────────────────
const LS_KEY = 'macropad-assignments'

function loadAssignments() {
  try {
    return JSON.parse(localStorage.getItem(LS_KEY) ?? '{}')
  } catch {
    return {}
  }
}

function saveAssignments(assignments) {
  localStorage.setItem(LS_KEY, JSON.stringify(assignments))
}

// ─── WebHID availability check ────────────────────────────────────────────────
const WEBHID_SUPPORTED = typeof navigator !== 'undefined' && 'hid' in navigator

// ─── All control names in layout order ────────────────────────────────────────
const ALL_CONTROLS = [
  'button1', 'button2', 'button3',
  'button4', 'button5', 'button6',
  'knob_ccw', 'knob_click', 'knob_cw',
]

// ─── App ──────────────────────────────────────────────────────────────────────
export default function App() {
  // Device
  const [device, setDevice]   = useState(null)
  const [status, setStatus]   = useState('idle') // 'idle' | 'busy' | 'error'

  // Assignments: { [controlName]: { modifier, keycode, label } }
  // These are the *saved* (persisted) assignments
  const [assignments, setAssignments] = useState(() => loadAssignments())

  // Pending: unsaved changes waiting to be sent to device
  // Map: controlName → { modifier, keycode, label }
  const [pending, setPending] = useState({})

  // Which control is currently selected for key capture
  const [selected, setSelected] = useState(null)

  // Activity log
  const [logs, setLogs] = useState([])

  // ── Logging ──────────────────────────────────────────────────────────────────
  const addLog = useCallback((msg) => {
    const ts = new Date().toLocaleTimeString()
    setLogs((prev) => [...prev, `[${ts}] ${msg}`])
  }, [])

  // ── Connect ──────────────────────────────────────────────────────────────────
  const handleConnect = async () => {
    try {
      setStatus('busy')
      addLog('Requesting device access…')
      const d = await connectDevice(addLog)
      setDevice(d)
      addLog(
        `✓ Connected: "${d.productName}" ` +
        `(VID=0x${d.vendorId.toString(16)} PID=0x${d.productId.toString(16)})`
      )
      setStatus('idle')
    } catch (err) {
      addLog(`✗ Connect failed: ${err.message}`)
      setStatus('error')
    }
  }

  // ── Disconnect ───────────────────────────────────────────────────────────────
  const handleDisconnect = async () => {
    if (!device) return
    try { await device.close() } catch { /* already gone */ }
    setDevice(null)
    setStatus('idle')
    setSelected(null)
    addLog('Device closed.')
  }

  // ── Select a control ─────────────────────────────────────────────────────────
  const handleSelect = useCallback((name) => {
    setSelected((prev) => prev === name ? null : name) // toggle off if already selected
  }, [])

  // ── Quick-assign from media picker ───────────────────────────────────────────
  const handleQuickAssign = useCallback((preset) => {
    if (!selected) return
    setPending((prev) => ({ ...prev, [selected]: preset }))
    addLog(`⬦ Queued: ${selected} → ${preset.label}`)
    setSelected(null)
  }, [selected, addLog])

  // ── Key capture via global keydown ───────────────────────────────────────────
  useEffect(() => {
    if (!selected) return

    const onKeyDown = (e) => {
      e.preventDefault()
      const combo = captureKeyCombo(e)
      if (!combo) return  // bare modifier key, or unknown key

      // Merge into pending
      setPending((prev) => ({ ...prev, [selected]: combo }))
      addLog(`⬦ Queued: ${selected} → ${combo.label}`)

      // Deselect after capture
      setSelected(null)
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [selected, addLog])

  // ── Save pending changes to device ───────────────────────────────────────────
  const handleSave = async () => {
    if (!device || status === 'busy') return
    const controlNames = Object.keys(pending)
    if (!controlNames.length) return

    // Merge pending into assignments for the send call
    const merged = { ...assignments, ...pending }

    try {
      setStatus('busy')
      await assignAll(device, merged, controlNames, addLog)

      // Commit: move pending → saved
      setAssignments(merged)
      saveAssignments(merged)
      setPending({})
      setStatus('idle')
      addLog('✓ Assignments persisted to localStorage.')
    } catch (err) {
      addLog(`✗ Save failed: ${err.message}`)
      setStatus('error')
    }
  }

  // ── Discard pending ───────────────────────────────────────────────────────────
  const handleDiscardAll = () => {
    setPending({})
    setSelected(null)
    addLog('Pending changes discarded.')
  }

  // ── Merged view: saved + pending (pending wins) ───────────────────────────────
  const displayAssignments = { ...assignments, ...pending }
  const pendingSet = new Set(Object.keys(pending))

  // ── Unsupported browser ──────────────────────────────────────────────────────
  if (!WEBHID_SUPPORTED) {
    return (
      <div style={{ ...s.page, ...s.unsupportedPage }}>
        <div style={{ fontSize: '2.5rem' }}>⚠️</div>
        <h2 style={{ margin: 0 }}>WebHID Not Supported</h2>
        <p style={{ color: '#94a3b8', maxWidth: 360 }}>
          This app requires <strong>Chrome or Edge on desktop</strong> served
          from <code>localhost</code> or an <code>https://</code> origin.
        </p>
      </div>
    )
  }

  // ── Render ───────────────────────────────────────────────────────────────────
  return (
    <div style={s.page}>
      <TopBar
        device={device}
        status={status}
        onConnect={handleConnect}
        onDisconnect={handleDisconnect}
      />

      <DeviceChassis
        assignments={displayAssignments}
        pendingSet={pendingSet}
        selected={selected}
        onSelect={handleSelect}
      />

      <CaptureHint selected={selected} />

      <MediaPicker selected={selected} onAssign={handleQuickAssign} />

      <SaveBar
        pendingCount={pendingSet.size}
        device={device}
        status={status}
        onSave={handleSave}
        onClearAll={handleDiscardAll}
      />

      <LogPanel
        logs={logs}
        onClear={() => setLogs([])}
      />

      <Footer />
    </div>
  )
}
