import { s, COLOR } from '../styles.js'

export function Footer() {
  return (
    <div style={{
      marginTop: 28,
      paddingTop: 16,
      borderTop: `1px solid #1e293b`,
      display: 'flex',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 8,
      fontSize: '0.75rem',
      color: '#334155',
    }}>
      <span>
        100% vibe coded — built with Claude as an AI pair-programming experiment.
      </span>
      <span>
        Need layers, LEDs, mouse buttons &amp; more?{' '}
        <a
          href="https://github.com/rOzzy1987/MacroPad"
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: '#4a7aaa', textDecoration: 'none' }}
          onMouseEnter={(e) => { e.currentTarget.style.textDecoration = 'underline' }}
          onMouseLeave={(e) => { e.currentTarget.style.textDecoration = 'none' }}
        >
          rOzzy1987/MacroPad ↗
        </a>
      </span>
    </div>
  )
}

export function StatusBadge({ device, status }) {
  const connected = !!device
  const color = connected
    ? (status === 'busy' ? COLOR.amber : COLOR.green)
    : (status === 'error' ? COLOR.red : COLOR.textDim)
  const dot = connected
    ? (status === 'busy' ? '⏳' : '●')
    : (status === 'error' ? '✗' : '○')
  const label = connected
    ? (status === 'busy' ? 'Sending…' : device.productName)
    : (status === 'error' ? 'Error' : 'Not connected')

  return (
    <div style={s.badge(color)}>
      <span>{dot}</span>
      <span>{label}</span>
    </div>
  )
}

export function TopBar({ device, status, onConnect, onDisconnect }) {
  const busy = status === 'busy'

  return (
    <div style={s.topBar}>
      <h1 style={s.title}>🎛️ Macro Pad Configurator</h1>
      <div style={s.topRight}>
        <StatusBadge device={device} status={status} />
        {!device ? (
          <button
            style={s.btn(s.btnConnect)}
            onClick={onConnect}
            disabled={busy}
          >
            🔌 Connect
          </button>
        ) : (
          <button
            style={s.btn(s.btnDisconnect)}
            onClick={onDisconnect}
            disabled={busy}
          >
            ⏏ Disconnect
          </button>
        )}
      </div>
    </div>
  )
}
