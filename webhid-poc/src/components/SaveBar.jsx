import { s, COLOR } from '../styles.js'

export function SaveBar({ pendingCount, device, status, onSave, onClearAll }) {
  const canSave = pendingCount > 0 && !!device && status !== 'busy'
  const hasPending = pendingCount > 0

  return (
    <div style={s.saveBar}>
      <button
        style={s.btn(s.btnSave(canSave))}
        onClick={onSave}
        disabled={!canSave}
        title={!device ? 'Connect device first' : !hasPending ? 'No pending changes' : ''}
      >
        💾 Save to Device
      </button>

      {hasPending ? (
        <span style={s.pendingCount}>
          {pendingCount} unsaved change{pendingCount !== 1 ? 's' : ''}
        </span>
      ) : (
        <span style={{ fontSize: '0.82rem', color: COLOR.textDim }}>
          No pending changes
        </span>
      )}

      {hasPending && (
        <button
          style={{
            ...s.btn(),
            marginLeft: 'auto',
            fontSize: '0.78rem',
            padding: '5px 12px',
            color: COLOR.textDim,
          }}
          onClick={onClearAll}
        >
          ✕ Discard all
        </button>
      )}
    </div>
  )
}
