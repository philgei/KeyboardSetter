// ─── Shared design tokens ─────────────────────────────────────────────────────
export const COLOR = {
  bg:          '#0f172a',   // page background
  surface:     '#1e293b',   // cards, panels
  surfaceDeep: '#020617',   // log area
  border:      '#334155',
  borderLight: '#1e293b',
  text:        '#e2e8f0',
  textMuted:   '#94a3b8',
  textDim:     '#475569',
  green:       '#22c55e',
  red:         '#ef4444',
  amber:       '#f59e0b',
  blue:        '#3b82f6',
  blueDark:    '#1d4ed8',
  accent:      '#7dd3fc',   // selected highlight
  orange:      '#f97316',   // pending-change dot
}

export const FONT = "system-ui, -apple-system, sans-serif"
export const MONO = "'Cascadia Code', 'Fira Code', 'Courier New', monospace"

// ─── Shared component styles ──────────────────────────────────────────────────
export const s = {
  page: {
    maxWidth: 700,
    margin: '0 auto',
    padding: '32px 20px',
    fontFamily: FONT,
    color: COLOR.text,
    background: COLOR.bg,
    minHeight: '100vh',
  },

  // Top bar
  topBar: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
    paddingBottom: 16,
    borderBottom: `1px solid ${COLOR.borderLight}`,
    flexWrap: 'wrap',
    gap: 12,
  },
  title: {
    fontSize: '1.3rem',
    fontWeight: 700,
    margin: 0,
    letterSpacing: '-0.01em',
  },
  topRight: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
  },

  // Buttons
  btn: (extra = {}) => ({
    padding: '8px 16px',
    borderRadius: 7,
    border: `1px solid ${COLOR.border}`,
    background: COLOR.surface,
    color: COLOR.text,
    cursor: 'pointer',
    fontSize: '0.88rem',
    fontFamily: FONT,
    transition: 'opacity 0.15s',
    ...extra,
  }),
  btnConnect: {
    background: '#14532d',
    borderColor: COLOR.green,
    color: COLOR.green,
  },
  btnDisconnect: {
    background: '#7f1d1d',
    borderColor: COLOR.red,
    color: '#fca5a5',
  },
  btnSave: (enabled) => ({
    background: enabled ? COLOR.blueDark : COLOR.surface,
    borderColor: enabled ? COLOR.blue : COLOR.border,
    color: enabled ? '#fff' : COLOR.textDim,
    cursor: enabled ? 'pointer' : 'not-allowed',
    fontWeight: 600,
  }),

  // Status badge
  badge: (color) => ({
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    padding: '4px 12px',
    borderRadius: 20,
    border: `1px solid ${color}`,
    fontSize: '0.82rem',
    fontWeight: 500,
    color,
    whiteSpace: 'nowrap',
  }),

  // Chassis
  chassis: {
    background: '#1a2540',
    border: '3px solid #2d3f6b',
    borderRadius: 20,
    padding: '20px 24px 24px',
    marginBottom: 18,
    boxShadow: '0 4px 24px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.04)',
    position: 'relative',
  },
  chassisLabel: {
    fontSize: '0.68rem',
    color: '#4a5a7a',
    fontWeight: 600,
    letterSpacing: '0.12em',
    textTransform: 'uppercase',
    marginBottom: 14,
  },

  // Button grid
  buttonGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: 10,
    marginBottom: 18,
  },

  // Control cell (button or rotary part)
  cell: (selected, hasAssignment, pending) => ({
    position: 'relative',
    background: selected ? '#1e3a5f' : '#111c35',
    border: `2px solid ${selected ? COLOR.accent : (hasAssignment ? '#2d4a7a' : '#1e2d4a')}`,
    borderRadius: 10,
    padding: '10px 8px 8px',
    cursor: 'pointer',
    textAlign: 'center',
    transition: 'border-color 0.15s, background 0.15s',
    outline: selected ? `2px solid ${COLOR.accent}` : 'none',
    outlineOffset: 2,
    userSelect: 'none',
  }),
  cellName: {
    fontSize: '0.68rem',
    color: '#4a6a9a',
    fontWeight: 600,
    letterSpacing: '0.08em',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  cellIcon: {
    fontSize: '1.1rem',
    marginBottom: 2,
  },
  cellLabel: (hasAssignment) => ({
    fontSize: '0.78rem',
    fontFamily: MONO,
    color: hasAssignment ? COLOR.accent : COLOR.textDim,
    marginTop: 2,
    minHeight: 16,
    wordBreak: 'break-all',
  }),
  pendingDot: {
    position: 'absolute',
    top: 5,
    right: 6,
    width: 7,
    height: 7,
    borderRadius: '50%',
    background: COLOR.orange,
  },

  // Rotary section
  rotaryRow: {
    display: 'flex',
    alignItems: 'stretch',
    gap: 10,
  },
  knobCircle: (selected) => ({
    width: 54,
    height: 54,
    borderRadius: '50%',
    background: 'radial-gradient(circle at 35% 35%, #3d4f75, #1a2540)',
    border: `3px solid ${selected ? COLOR.accent : '#2d3f6b'}`,
    flexShrink: 0,
    alignSelf: 'center',
    boxShadow: '0 2px 8px rgba(0,0,0,0.5)',
  }),

  // Capture hint
  captureHint: (visible) => ({
    background: '#1a2a1a',
    border: `1px solid ${visible ? '#4ade80' : COLOR.border}`,
    borderRadius: 8,
    padding: '10px 16px',
    marginBottom: 14,
    fontSize: '0.88rem',
    color: visible ? '#86efac' : COLOR.textDim,
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    minHeight: 42,
    transition: 'border-color 0.2s, color 0.2s',
  }),

  // Save bar
  saveBar: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    marginBottom: 18,
  },
  pendingCount: {
    fontSize: '0.82rem',
    color: COLOR.orange,
    fontWeight: 500,
  },

  // Log panel
  logWrap: {
    background: COLOR.surfaceDeep,
    border: `1px solid ${COLOR.borderLight}`,
    borderRadius: 8,
    overflow: 'hidden',
  },
  logBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '6px 12px',
    background: COLOR.surface,
    borderBottom: `1px solid ${COLOR.border}`,
    fontSize: '0.8rem',
    color: COLOR.textMuted,
  },
  logPre: {
    margin: 0,
    padding: '10px 14px',
    fontSize: '0.78rem',
    lineHeight: 1.7,
    color: '#86efac',
    fontFamily: MONO,
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-all',
    minHeight: 80,
    maxHeight: 220,
    overflowY: 'auto',
  },
  clearBtn: {
    background: 'none',
    border: `1px solid ${COLOR.border}`,
    color: COLOR.textDim,
    borderRadius: 4,
    padding: '2px 8px',
    cursor: 'pointer',
    fontSize: '0.75rem',
    fontFamily: FONT,
  },

  unsupportedPage: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '80vh',
    gap: 12,
    textAlign: 'center',
  },
}
