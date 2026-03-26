import { useState, useCallback } from 'react'
import { connectDevice, assignKey, CONTROLS, KEYCODES, MODIFIERS } from './hid/macropad.js'

// ─── WebHID availability ──────────────────────────────────────────────────────
// WebHID requires Chrome/Edge on desktop in a secure context (localhost or https).
const WEBHID_SUPPORTED = typeof navigator !== 'undefined' && 'hid' in navigator

// ─── Hardcoded PoC action: set button2 → x ───────────────────────────────────
const POC_CONTROL  = CONTROLS.button2    // 0x02
const POC_MODIFIER = MODIFIERS.none      // 0x00
const POC_KEYCODE  = KEYCODES.x          // 0x1b

// ─── App ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [device, setDevice] = useState(null)   // HIDDevice | null
  const [status, setStatus] = useState('idle') // 'idle' | 'busy' | 'error'
  const [logs,   setLogs  ] = useState([])     // string[]

  const addLog = useCallback((msg) => {
    const ts = new Date().toLocaleTimeString()
    setLogs((prev) => [...prev, `[${ts}] ${msg}`])
  }, [])

  // ── Connect ─────────────────────────────────────────────────────────────────
  const handleConnect = async () => {
    try {
      setStatus('busy')
      addLog('Requesting device access…')
      const d = await connectDevice()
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
    try { await device.close() } catch { /* device may already be gone */ }
    setDevice(null)
    setStatus('idle')
    addLog('Device closed.')
  }

  // ── PoC action ───────────────────────────────────────────────────────────────
  const handleSetButton2X = async () => {
    if (!device) return
    try {
      setStatus('busy')
      addLog('─── Set button2 → x ───')
      await assignKey(device, POC_CONTROL, POC_MODIFIER, POC_KEYCODE, addLog)
      setStatus('idle')
    } catch (err) {
      addLog(`✗ Error: ${err.message}`)
      setStatus('error')
    }
  }

  // ── Render ───────────────────────────────────────────────────────────────────
  if (!WEBHID_SUPPORTED) return <Unsupported />

  return (
    <div style={s.page}>
      <h1 style={s.title}>🎛️ WebHID Macro Pad PoC</h1>

      {/* Status */}
      <StatusBadge status={status} device={device} />

      {/* Buttons */}
      <div style={s.row}>
        {!device ? (
          <button style={s.btn} onClick={handleConnect} disabled={status === 'busy'}>
            🔌 Connect Device
          </button>
        ) : (
          <button style={{ ...s.btn, ...s.btnRed }} onClick={handleDisconnect} disabled={status === 'busy'}>
            ⏏ Disconnect
          </button>
        )}

        <button
          style={{ ...s.btn, ...s.btnBlue, opacity: (!device || status === 'busy') ? 0.45 : 1 }}
          onClick={handleSetButton2X}
          disabled={!device || status === 'busy'}
          title={!device ? 'Connect a device first' : 'Send INIT → QUERY → SET → SAVE'}
        >
          ⌨️ Set <kbd style={s.kbd}>button2</kbd> → <kbd style={s.kbd}>x</kbd>
        </button>
      </div>

      {/* Protocol detail */}
      <ProtocolInfo />

      {/* Log */}
      <LogPanel logs={logs} onClear={() => setLogs([])} />
    </div>
  )
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function Unsupported() {
  return (
    <div style={{ ...s.page, textAlign: 'center', paddingTop: 80 }}>
      <h1 style={{ fontSize: '2rem', marginBottom: 16 }}>⚠️ WebHID Not Supported</h1>
      <p style={{ color: '#94a3b8', marginBottom: 10 }}>
        This page requires <strong>Chrome or Edge on desktop</strong>.
      </p>
      <p style={{ color: '#94a3b8', marginBottom: 10 }}>
        It must also be served from <code>localhost</code> or an <code>https://</code> origin.
      </p>
      <p style={{ color: '#475569', fontSize: '0.85rem', marginTop: 20 }}>
        <code>typeof navigator.hid === 'undefined'</code>
      </p>
    </div>
  )
}

function StatusBadge({ status, device }) {
  const connected = !!device
  const color = connected
    ? (status === 'busy' ? '#f59e0b' : '#22c55e')
    : (status === 'error' ? '#ef4444' : '#475569')
  const label = connected
    ? (status === 'busy' ? '⏳ Sending commands…' : `✓ ${device.productName}`)
    : (status === 'error' ? '✗ Error — see log below' : '○ No device connected')

  return <div style={{ ...s.badge, borderColor: color, color }}>{label}</div>
}

function ProtocolInfo() {
  return (
    <div style={s.info}>
      <div style={{ fontWeight: 600, marginBottom: 6, color: '#cbd5e1' }}>
        Protocol — 4-step sequence (10 ms between each):
      </div>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: '0.8rem' }}>
        <thead>
          <tr style={{ color: '#64748b' }}>
            <th style={s.th}>Step</th>
            <th style={s.th}>Payload sent (Report ID 0x03 + 63 bytes)</th>
          </tr>
        </thead>
        <tbody>
          {[
            ['INIT',  '[0x03, 0xa1, 0x01, 0x00, …×60]'],
            ['QUERY', '[0x03, 0x02, 0x11, 0x01, 0x00, …×59]'],
            ['SET',   '[0x03, 0x02, 0x11, 0x01, 0x01, 0x00, 0x1b, …×57]'],
            ['SAVE',  '[0x03, 0xaa, 0xaa, 0x00, …×60]'],
          ].map(([step, bytes]) => (
            <tr key={step}>
              <td style={s.td}><strong style={{ color: '#7dd3fc' }}>{step}</strong></td>
              <td style={{ ...s.td, fontFamily: 'monospace', color: '#86efac' }}>{bytes}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div style={{ marginTop: 8, fontSize: '0.75rem', color: '#475569' }}>
        keycode 0x1b = 'x' (HID spec, not ASCII) · modifier 0x00 = none · control 0x02 = button2
      </div>
    </div>
  )
}

function LogPanel({ logs, onClear }) {
  return (
    <div style={s.logWrap}>
      <div style={s.logBar}>
        <span>📋 Activity log</span>
        <button style={s.clearBtn} onClick={onClear}>Clear</button>
      </div>
      <pre style={s.log}>
        {logs.length === 0 ? '(no activity yet — connect the device and press the button above)' : logs.join('\n')}
      </pre>
    </div>
  )
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const s = {
  page: {
    maxWidth: 660,
    margin: '0 auto',
    padding: '40px 24px',
    fontFamily: 'system-ui, -apple-system, sans-serif',
    color: '#e2e8f0',
    background: '#0f172a',
    minHeight: '100vh',
  },
  title: {
    fontSize: '1.55rem',
    fontWeight: 700,
    marginBottom: 20,
    paddingBottom: 14,
    borderBottom: '1px solid #1e293b',
  },
  badge: {
    display: 'inline-block',
    padding: '5px 14px',
    borderRadius: 20,
    border: '1px solid',
    fontSize: '0.88rem',
    fontWeight: 500,
    marginBottom: 20,
    letterSpacing: '0.01em',
  },
  row: {
    display: 'flex',
    gap: 10,
    marginBottom: 20,
    flexWrap: 'wrap',
  },
  btn: {
    padding: '10px 18px',
    borderRadius: 8,
    border: '1px solid #334155',
    background: '#1e293b',
    color: '#e2e8f0',
    cursor: 'pointer',
    fontSize: '0.92rem',
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    transition: 'opacity 0.15s',
  },
  btnBlue:  { background: '#1d4ed8', borderColor: '#3b82f6' },
  btnRed:   { background: '#7f1d1d', borderColor: '#ef4444' },
  kbd: {
    background: '#334155',
    border: '1px solid #475569',
    borderRadius: 4,
    padding: '1px 6px',
    fontSize: '0.82em',
    fontFamily: 'monospace',
  },
  info: {
    background: '#1e293b',
    border: '1px solid #334155',
    borderRadius: 8,
    padding: '14px 18px',
    marginBottom: 20,
    color: '#94a3b8',
    fontSize: '0.85rem',
  },
  th: {
    textAlign: 'left',
    padding: '4px 8px 4px 0',
    borderBottom: '1px solid #334155',
    fontWeight: 500,
  },
  td: {
    padding: '5px 8px 5px 0',
    borderBottom: '1px solid #1e293b',
    verticalAlign: 'top',
  },
  logWrap: {
    background: '#020617',
    border: '1px solid #1e293b',
    borderRadius: 8,
    overflow: 'hidden',
  },
  logBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '7px 14px',
    background: '#1e293b',
    borderBottom: '1px solid #334155',
    fontSize: '0.83rem',
    color: '#94a3b8',
  },
  clearBtn: {
    background: 'none',
    border: '1px solid #334155',
    color: '#64748b',
    borderRadius: 4,
    padding: '2px 8px',
    cursor: 'pointer',
    fontSize: '0.78rem',
  },
  log: {
    margin: 0,
    padding: '12px 16px',
    fontSize: '0.8rem',
    lineHeight: 1.75,
    color: '#86efac',
    fontFamily: "'Cascadia Code', 'Fira Code', 'Courier New', monospace",
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-all',
    minHeight: 110,
    maxHeight: 300,
    overflowY: 'auto',
  },
}
