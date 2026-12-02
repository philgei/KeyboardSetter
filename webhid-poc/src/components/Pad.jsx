import { CONTROLS } from '../hid/protocol.js'
import { actionLabel } from '../profile.js'

const KEYS = CONTROLS.filter((c) => c.id.startsWith('button'))
const KNOB = ['knob_ccw', 'knob_click', 'knob_cw'].map((id) => CONTROLS.find((c) => c.id === id))

function Cell({ c, a, selected, dirty, hit, onSelect, className = '' }) {
  return (
    <button
      type="button"
      className={`cell ${className} ${selected ? 'sel' : ''} ${dirty ? 'dirty' : ''} ${hit ? 'hit' : ''} ${a ? '' : 'empty'}`}
      onClick={() => onSelect(c.id)}
      aria-pressed={selected}
      aria-label={`${c.label}: ${actionLabel(a) ?? 'not set'}`}
      title={`${c.label}: ${actionLabel(a) ?? 'not set'}`}
    >
      <span className="cid">{c.short} {c.id.startsWith('knob') && c.label.replace('Knob ', '')}</span>
      <span className="clabel">{actionLabel(a) ?? 'not set'}</span>
    </button>
  )
}

export function Pad({ layer, selected, onSelect, dirty, hit }) {
  const p = (c, cls) => (
    <Cell key={c.id} c={c} a={layer[c.id]} selected={selected === c.id} dirty={dirty.has(c.id)} hit={hit === c.id} onSelect={onSelect} className={cls} />
  )
  return (
    <div className="pad">
      <div className="knob-row">
        {p(KNOB[0], 'knob-side')}
        <button type="button" className={`knob ${selected === 'knob_click' ? 'sel' : ''}`} onClick={() => onSelect('knob_click')} aria-label="Knob press">
          <span />
        </button>
        {p(KNOB[2], 'knob-side')}
      </div>
      {p(KNOB[1], 'knob-press')}
      <div className="keys">{KEYS.map((c) => p(c, 'key'))}</div>
    </div>
  )
}
