import { s, COLOR } from '../styles.js'

// ─── Icons for each control ───────────────────────────────────────────────────
const CONTROL_ICON = {
  button1:    '①',
  button2:    '②',
  button3:    '③',
  button4:    '④',
  button5:    '⑤',
  button6:    '⑥',
  knob_ccw:   '◀',
  knob_click: '●',
  knob_cw:    '▶',
}

// Human-readable short names shown below the icon
const CONTROL_DISPLAY = {
  button1:    'BTN 1',
  button2:    'BTN 2',
  button3:    'BTN 3',
  button4:    'BTN 4',
  button5:    'BTN 5',
  button6:    'BTN 6',
  knob_ccw:   'CCW',
  knob_click: 'PRESS',
  knob_cw:    'CW',
}

// ─── Single control cell ──────────────────────────────────────────────────────
function ControlCell({ name, assignment, pending, selected, onSelect }) {
  const hasSavedAssignment = !!assignment
  const isPending = pending

  return (
    <div
      style={s.cell(selected, hasSavedAssignment, isPending)}
      onClick={() => onSelect(name)}
      title={`Click to select ${CONTROL_DISPLAY[name]}, then press a key`}
    >
      {/* Pending-change orange dot */}
      {isPending && <div style={s.pendingDot} />}

      {/* Icon */}
      <div style={s.cellIcon}>{CONTROL_ICON[name]}</div>

      {/* Short label */}
      <div style={s.cellName}>{CONTROL_DISPLAY[name]}</div>

      {/* Assigned key */}
      <div style={s.cellLabel(hasSavedAssignment)}>
        {assignment?.label ?? '—'}
      </div>
    </div>
  )
}

// ─── 2×3 button grid ─────────────────────────────────────────────────────────
function ButtonGrid({ assignments, pendingSet, selected, onSelect }) {
  const buttons = ['button1', 'button2', 'button3', 'button4', 'button5', 'button6']

  return (
    <div style={s.buttonGrid}>
      {buttons.map((name) => (
        <ControlCell
          key={name}
          name={name}
          assignment={assignments[name]}
          pending={pendingSet.has(name)}
          selected={selected === name}
          onSelect={onSelect}
        />
      ))}
    </div>
  )
}

// ─── Rotary encoder row ───────────────────────────────────────────────────────
function RotarySection({ assignments, pendingSet, selected, onSelect }) {
  const knobSelected = selected === 'knob_click'

  return (
    <div style={s.rotaryRow}>
      {/* CCW */}
      <div style={{ flex: 1 }}>
        <ControlCell
          name="knob_ccw"
          assignment={assignments.knob_ccw}
          pending={pendingSet.has('knob_ccw')}
          selected={selected === 'knob_ccw'}
          onSelect={onSelect}
        />
      </div>

      {/* Knob circle + click cell stacked */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
        {/* Decorative knob circle — clicking it also selects knob_click */}
        <div
          style={s.knobCircle(knobSelected)}
          onClick={() => onSelect('knob_click')}
          title="Click to select knob press"
        />
        <ControlCell
          name="knob_click"
          assignment={assignments.knob_click}
          pending={pendingSet.has('knob_click')}
          selected={knobSelected}
          onSelect={onSelect}
        />
      </div>

      {/* CW */}
      <div style={{ flex: 1 }}>
        <ControlCell
          name="knob_cw"
          assignment={assignments.knob_cw}
          pending={pendingSet.has('knob_cw')}
          selected={selected === 'knob_cw'}
          onSelect={onSelect}
        />
      </div>
    </div>
  )
}

// ─── Device chassis shell ─────────────────────────────────────────────────────
export function DeviceChassis({ assignments, pendingSet, selected, onSelect }) {
  return (
    <div style={s.chassis}>
      <div style={s.chassisLabel}>Macro Pad — VID 0x1189 · PID 0x8890</div>

      <ButtonGrid
        assignments={assignments}
        pendingSet={pendingSet}
        selected={selected}
        onSelect={onSelect}
      />

      {/* Separator */}
      <div style={{
        borderTop: `1px solid #2d3f6b`,
        marginBottom: 14,
      }} />

      <div style={{
        fontSize: '0.68rem',
        color: '#4a5a7a',
        fontWeight: 600,
        letterSpacing: '0.1em',
        textTransform: 'uppercase',
        marginBottom: 10,
      }}>
        Rotary Encoder
      </div>

      <RotarySection
        assignments={assignments}
        pendingSet={pendingSet}
        selected={selected}
        onSelect={onSelect}
      />
    </div>
  )
}
