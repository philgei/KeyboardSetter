import { s, COLOR } from '../styles.js'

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
