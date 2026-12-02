import { CONTROLS, MEDIA_BY_ID, MOUSE_BY_ID, MEDIA } from './hid/protocol.js'
import { stepLabel } from './hid/keys.js'

// Profile shape (v2):
// { version: 2, layers: { 1: { button1: action, ... }, 2: {...}, 3: {...} }, led: { 1: mode } }
// action = { type:'key', steps:[{mod,code}] } | { type:'media', media } |
//          { type:'mouse', mouse, mod } | { type:'none' }

const LS_KEY = 'macropad-profile-v2'
const LS_KEY_V1 = 'macropad-assignments'

export const emptyProfile = () => ({ version: 2, layers: { 1: {}, 2: {}, 3: {} }, led: {} })

export function actionLabel(a) {
  if (!a) return null
  switch (a.type) {
    case 'key': return a.steps.map(stepLabel).join('  ›  ')
    case 'media': return MEDIA_BY_ID[a.media]?.label ?? a.media
    case 'mouse': return MOUSE_BY_ID[a.mouse]?.label ?? a.mouse
    case 'none': return 'Disabled'
    default: return '?'
  }
}

export const sameAction = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null)

/** Convert the v1 localStorage format (single layer, label strings) to v2. */
function migrateV1(old) {
  const p = emptyProfile()
  for (const [id, a] of Object.entries(old ?? {})) {
    if (!CONTROLS.some((c) => c.id === id) || !a) continue
    if (a.type === 'media' && a.mediaKey) {
      const m = MEDIA.find((x) => x.usage === a.mediaKey.b1)
      if (m) p.layers[1][id] = { type: 'media', media: m.id }
    } else if (typeof a.keycode === 'number') {
      p.layers[1][id] = { type: 'key', steps: [{ mod: a.modifier ?? 0, code: a.keycode }] }
    }
  }
  return p
}

export function validateProfile(p) {
  if (!p || p.version !== 2 || typeof p.layers !== 'object') throw new Error('Not a v2 macro pad profile')
  const out = emptyProfile()
  for (const l of [1, 2, 3]) {
    for (const [id, a] of Object.entries(p.layers[l] ?? {})) {
      if (!CONTROLS.some((c) => c.id === id)) continue
      if (!['key', 'media', 'mouse', 'none'].includes(a?.type)) continue
      out.layers[l][id] = a
    }
    if (Number.isInteger(p.led?.[l])) out.led[l] = p.led[l]
  }
  return out
}

export function loadProfile() {
  try {
    const raw = localStorage.getItem(LS_KEY)
    if (raw) return validateProfile(JSON.parse(raw))
    const v1 = localStorage.getItem(LS_KEY_V1)
    if (v1) return migrateV1(JSON.parse(v1))
  } catch { /* corrupt storage: start fresh */ }
  return emptyProfile()
}

export function storeProfile(p) {
  localStorage.setItem(LS_KEY, JSON.stringify(p))
}
