// Pure protocol layer for the 1189:8890 "MINI KeyBoard" (6 keys + 1 knob).
// No WebHID calls here: every function returns plain byte arrays, so the
// frames can be unit-tested and shown in the UI before anything is sent.
//
// Sources, cross-checked:
//  - rOzzy1987/MacroPad, Legacy protocol (KeyFunctionReport, MouseFunctionReport,
//    LedFunctionReport, LayerSelectionReport, WriteFlashReport, MediaKey v3)
//  - jgt87/Macropad custom/PROTOCOL.md (decompiled vendor app, report ID 3)

export const VENDOR_ID = 0x1189
export const PRODUCT_ID = 0x8890
export const VENDOR_USAGE_PAGE = 0xff00
export const REPORT_ID = 0x03
export const REPORT_BYTES = 64 // data bytes after the report ID

export const LAYERS = [1, 2, 3]
export const MAX_MACRO_STEPS = 5

export const KEY_TYPE = { key: 0x01, media: 0x02, mouse: 0x03, led: 0x08 }

const OP_LAYER = 0xa1
const OP_SAVE = 0xaa
const OP_LED = 0xb0

// Control IDs. Knob IDs are InputAction - 10 in rOzzy1987/MacroPad:
// Knob1Left = 13, Knob1Push = 14, Knob1Right = 15.
export const CONTROLS = [
  { id: 'button1', code: 0x01, label: 'Key 1', short: '1' },
  { id: 'button2', code: 0x02, label: 'Key 2', short: '2' },
  { id: 'button3', code: 0x03, label: 'Key 3', short: '3' },
  { id: 'button4', code: 0x04, label: 'Key 4', short: '4' },
  { id: 'button5', code: 0x05, label: 'Key 5', short: '5' },
  { id: 'button6', code: 0x06, label: 'Key 6', short: '6' },
  { id: 'knob_ccw', code: 0x0d, label: 'Knob left', short: '⟲' },
  { id: 'knob_click', code: 0x0e, label: 'Knob press', short: '●' },
  { id: 'knob_cw', code: 0x0f, label: 'Knob right', short: '⟳' },
]
export const CONTROL_BY_ID = Object.fromEntries(CONTROLS.map((c) => [c.id, c]))

export const MOD = { ctrl: 0x01, shift: 0x02, alt: 0x04, gui: 0x08 }

// Consumer page usages (MediaKey "version 3" = report ID 3 firmware).
export const MEDIA = [
  { id: 'playpause', usage: 0xcd, label: 'Play / Pause', group: 'Playback' },
  { id: 'next', usage: 0xb5, label: 'Next track', group: 'Playback' },
  { id: 'prev', usage: 0xb6, label: 'Previous track', group: 'Playback' },
  { id: 'stop', usage: 0xb7, label: 'Stop', group: 'Playback' },
  { id: 'volup', usage: 0xe9, label: 'Volume up', group: 'Volume' },
  { id: 'voldown', usage: 0xea, label: 'Volume down', group: 'Volume' },
  { id: 'mute', usage: 0xe2, label: 'Mute', group: 'Volume' },
]
export const MEDIA_BY_ID = Object.fromEntries(MEDIA.map((m) => [m.id, m]))

export const MOUSE = [
  { id: 'left', buttons: 0x01, wheel: 0x00, label: 'Left click' },
  { id: 'right', buttons: 0x02, wheel: 0x00, label: 'Right click' },
  { id: 'middle', buttons: 0x04, wheel: 0x00, label: 'Middle click' },
  { id: 'wheelup', buttons: 0x00, wheel: 0x01, label: 'Wheel up' },
  { id: 'wheeldown', buttons: 0x00, wheel: 0xff, label: 'Wheel down' },
]
export const MOUSE_BY_ID = Object.fromEntries(MOUSE.map((m) => [m.id, m]))

export const LED_MODES = [
  { mode: 0, label: 'Off' },
  { mode: 1, label: 'Steady (one LED)' },
  { mode: 2, label: 'Colour cycle' },
  { mode: 3, label: 'Breathing (freezes current colour)' },
]

// ── Frame builders ───────────────────────────────────────────────────────────

/** Zero-padded 64-byte payload (report ID is sent separately by WebHID). */
export function frame(bytes) {
  const buf = new Uint8Array(REPORT_BYTES)
  bytes.forEach((b, i) => { buf[i] = b & 0xff })
  return buf
}

const typeByte = (layer, type) => ((layer << 4) | type) & 0xff

function assertLayer(layer) {
  if (!LAYERS.includes(layer)) throw new Error(`Invalid layer ${layer}`)
}

function controlCode(controlId) {
  const c = CONTROL_BY_ID[controlId]
  if (!c) throw new Error(`Unknown control ${controlId}`)
  return c.code
}

export const layerFrame = (layer) => frame([OP_LAYER, layer])
export const saveFrame = () => frame([OP_SAVE, OP_SAVE])
export const saveLedFrame = () => frame([OP_SAVE, OP_LAYER])

/**
 * Key / macro. steps = [{ mod, code }], 1..5 entries.
 * Frame 0 is a header with the first modifier and keycode 0 (vendor quirk),
 * then one frame per step with its 1-based index.
 */
export function keyFrames(code, layer, steps) {
  if (!steps.length) steps = [{ mod: 0, code: 0 }] // clears the binding
  if (steps.length > MAX_MACRO_STEPS) throw new Error(`Max ${MAX_MACRO_STEPS} keystrokes`)
  const t = typeByte(layer, KEY_TYPE.key)
  const n = steps.length
  const out = [frame([code, t, n, 0, steps[0].mod, 0])]
  steps.forEach((s, i) => out.push(frame([code, t, n, i + 1, s.mod, s.code])))
  return out
}

export function mediaFrames(code, layer, usage) {
  return [frame([code, typeByte(layer, KEY_TYPE.media), usage & 0xff, (usage >> 8) & 0xff])]
}

export function mouseFrames(code, layer, { buttons, wheel }, mod = 0) {
  return [frame([code, typeByte(layer, KEY_TYPE.mouse), buttons, 0, 0, wheel, mod])]
}

/**
 * Full frame sequence for one binding: layer select → payload → save.
 * action: { type:'key', steps } | { type:'media', media } | { type:'mouse', mouse, mod }
 *         | { type:'none' }
 */
export function bindingFrames(controlId, layer, action) {
  assertLayer(layer)
  const code = controlCode(controlId)
  let body
  switch (action.type) {
    case 'key': body = keyFrames(code, layer, action.steps); break
    case 'none': body = keyFrames(code, layer, []); break
    case 'media': {
      const m = MEDIA_BY_ID[action.media]
      if (!m) throw new Error(`Unknown media key ${action.media}`)
      body = mediaFrames(code, layer, m.usage); break
    }
    case 'mouse': {
      const m = MOUSE_BY_ID[action.mouse]
      if (!m) throw new Error(`Unknown mouse action ${action.mouse}`)
      body = mouseFrames(code, layer, m, action.mod ?? 0); break
    }
    default: throw new Error(`Unknown action type ${action.type}`)
  }
  return [layerFrame(layer), ...body, saveFrame()]
}

export function ledFrames(layer, mode) {
  assertLayer(layer)
  return [frame([OP_LED, typeByte(layer, KEY_TYPE.led), mode]), saveLedFrame()]
}

// ── Labels ───────────────────────────────────────────────────────────────────

export function modLabel(mod, mac = false) {
  const p = []
  if (mod & MOD.ctrl) p.push(mac ? '⌃' : 'Ctrl')
  if (mod & MOD.shift) p.push(mac ? '⇧' : 'Shift')
  if (mod & MOD.alt) p.push(mac ? '⌥' : 'Alt')
  if (mod & MOD.gui) p.push(mac ? '⌘' : 'Win')
  return p
}

export function hex(bytes, len = 8) {
  return Array.from(bytes.slice(0, len), (b) => b.toString(16).padStart(2, '0')).join(' ')
}
