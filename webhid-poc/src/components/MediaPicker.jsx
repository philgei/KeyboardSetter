import { MEDIA_PRESETS } from '../hid/macropad.js'
import { COLOR, FONT } from '../styles.js'

// Group the presets for display
const GROUPS = [
  {
    label: 'Playback',
    keys: ['▶⏸ Play/Pause', '⏭ Next Track', '⏮ Prev Track'],
  },
  {
    label: 'Volume',
    keys: ['🔊 Vol+', '🔉 Vol-', '🔇 Mute'],
  },
]

export function MediaPicker({ selected, onAssign }) {
  if (!selected) return null

  return (
    <div style={styles.wrapper}>
      <div style={styles.header}>
        <span>🎵</span>
        <span>
          Media shortcut for <strong style={{ color: COLOR.accent }}>{selected}</strong>
          <span style={styles.note}> — or press any key combo above ↑</span>
        </span>
      </div>

      <div style={styles.groups}>
        {GROUPS.map((group) => (
          <div key={group.label} style={styles.group}>
            <div style={styles.groupLabel}>{group.label}</div>
            <div style={styles.pills}>
              {MEDIA_PRESETS
                .filter((p) => group.keys.includes(p.label))
                .map((preset) => (
                  <button
                    key={preset.label}
                    style={styles.pill}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = COLOR.accent
                      e.currentTarget.style.color = COLOR.accent
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = '#2d4a7a'
                      e.currentTarget.style.color = COLOR.textMuted
                    }}
                    onClick={() => onAssign(preset)}
                    title={`Assign ${preset.label} to ${selected}`}
                  >
                    {preset.label}
                  </button>
                ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

const styles = {
  wrapper: {
    background: '#111c35',
    border: `1px solid #2d4a7a`,
    borderRadius: 10,
    padding: '12px 16px',
    marginBottom: 14,
    fontFamily: FONT,
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    fontSize: '0.83rem',
    color: COLOR.textMuted,
    marginBottom: 10,
  },
  note: {
    color: '#3a5070',
    fontSize: '0.75rem',
  },
  groups: {
    display: 'flex',
    gap: 24,
    flexWrap: 'wrap',
  },
  group: {
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
  },
  groupLabel: {
    fontSize: '0.68rem',
    color: '#4a6a9a',
    fontWeight: 600,
    letterSpacing: '0.1em',
    textTransform: 'uppercase',
  },
  pills: {
    display: 'flex',
    gap: 6,
    flexWrap: 'wrap',
  },
  pill: {
    padding: '5px 12px',
    borderRadius: 6,
    border: `1px solid #2d4a7a`,
    background: '#162040',
    color: COLOR.textMuted,
    cursor: 'pointer',
    fontSize: '0.82rem',
    fontFamily: FONT,
    transition: 'border-color 0.12s, color 0.12s',
    whiteSpace: 'nowrap',
  },
}
