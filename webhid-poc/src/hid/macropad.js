// ─── Device identity ─────────────────────────────────────────────────────────
const VENDOR_ID  = 0x1189
const PRODUCT_ID = 0x8890

// The vendor-specific usage page we must target.
// A single USB device can expose several HID "collections". Chrome surfaces
// each collection as a separate HIDDevice in the requestDevice() array.
// We pick the one with usage_page 0xff00 (the config interface).
const VENDOR_USAGE_PAGE = 0xff00

// ─── Report framing ──────────────────────────────────────────────────────────
// sendReport(reportId, data) takes the ID separately, so `data` is 63 bytes.
// Wire frame = [reportId, ...data] = 64 bytes total.
const REPORT_ID    = 0x03
const REPORT_BYTES = 63

// ─── Key types (from MacroPad BLL: KeyType.cs) ───────────────────────────────
// Byte at Data[1] tells the firmware what kind of assignment this is.
const KEY_TYPE_BASIC      = 0x01  // Regular keyboard key + modifier
const KEY_TYPE_MULTIMEDIA = 0x02  // Consumer control (play/pause/vol etc.)

// ─── Control IDs ─────────────────────────────────────────────────────────────
// Confirmed from Python driver + MacroPad InputActionMapper (-10 offset for knobs):
//   Knob1Left(23)-10=13=0x0d, Knob1Push(24)-10=14=0x0e, Knob1Right(25)-10=15=0x0f
export const CONTROLS = {
  button1:    0x01,
  button2:    0x02,
  button3:    0x03,
  button4:    0x04,
  button5:    0x05,
  button6:    0x06,
  knob_ccw:   0x0d,  // Counter-clockwise rotation  (Knob1Left  → byte 13)
  knob_click: 0x0e,  // Knob press                  (Knob1Push  → byte 14)
  knob_cw:    0x0f,  // Clockwise rotation           (Knob1Right → byte 15)
}

// ─── Modifier flags ───────────────────────────────────────────────────────────
export const MODIFIERS = {
  none:  0x00,
  ctrl:  0x01,
  shift: 0x02,
  alt:   0x04,
  gui:   0x08,  // Windows/Command key
}

// ─── USB HID keycodes (keyboard page 0x07) ───────────────────────────────────
// Used only for KEY_TYPE_BASIC assignments.
// Source: HID Usage Tables spec + Python driver confirmation.
export const KEYCODES = {
  // Letters
  a: 0x04, b: 0x05, c: 0x06, d: 0x07, e: 0x08, f: 0x09,
  g: 0x0a, h: 0x0b, i: 0x0c, j: 0x0d, k: 0x0e, l: 0x0f,
  m: 0x10, n: 0x11, o: 0x12, p: 0x13, q: 0x14, r: 0x15,
  s: 0x16, t: 0x17, u: 0x18, v: 0x19, w: 0x1a, x: 0x1b,
  y: 0x1c, z: 0x1d,
  // Numbers
  '1': 0x1e, '2': 0x1f, '3': 0x20, '4': 0x21, '5': 0x22,
  '6': 0x23, '7': 0x24, '8': 0x25, '9': 0x26, '0': 0x27,
  // Special keys
  enter: 0x28, escape: 0x29, backspace: 0x2a, tab: 0x2b,
  space: 0x2c, minus: 0x2d, equal: 0x2e, leftbrace: 0x2f,
  rightbrace: 0x30, backslash: 0x31, semicolon: 0x33,
  apostrophe: 0x34, grave: 0x35, comma: 0x36, dot: 0x37,
  slash: 0x38, capslock: 0x39,
  // Function keys
  f1: 0x3a, f2: 0x3b, f3: 0x3c, f4: 0x3d, f5: 0x3e, f6: 0x3f,
  f7: 0x40, f8: 0x41, f9: 0x42, f10: 0x43, f11: 0x44, f12: 0x45,
  // Navigation
  printscreen: 0x46, scrolllock: 0x47, pause: 0x48,
  insert: 0x49, home: 0x4a, pageup: 0x4b, delete: 0x4c,
  end: 0x4d, pagedown: 0x4e, right: 0x4f, left: 0x50,
  down: 0x51, up: 0x52,
}

// ─── Media key byte pairs (Consumer page, KEY_TYPE_MULTIMEDIA) ───────────────
// Confirmed from live sniffing: usagePage=0xc, report sends the Consumer Usage
// ID as a little-endian 16-bit value (e.g. Vol+ = 0x0002 → bytes [02 00]).
//
// The SET command encodes these as b1=low byte, b2=high byte of the Usage ID.
// Source cross-checked against MacroPad MediaKey.cs *version 3* values which
// match the HID Consumer page spec exactly.
//
// Format: { b1, b2 } where the report is:
//   [controlId, KEY_TYPE_MULTIMEDIA(0x02), b1, b2, 0x00, ...]
//
export const MEDIA_KEYS = {
  playpause:  { b1: 0xCD, b2: 0x00, label: '▶⏸ Play/Pause' }, // Usage 0x00CD
  nexttrack:  { b1: 0xB5, b2: 0x00, label: '⏭ Next Track'  }, // Usage 0x00B5
  prevtrack:  { b1: 0xB6, b2: 0x00, label: '⏮ Prev Track'  }, // Usage 0x00B6
  mute:       { b1: 0xE2, b2: 0x00, label: '🔇 Mute'        }, // Usage 0x00E2
  volumeup:   { b1: 0xE9, b2: 0x00, label: '🔊 Vol+'        }, // Usage 0x00E9
  volumedown: { b1: 0xEA, b2: 0x00, label: '🔉 Vol-'        }, // Usage 0x00EA
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Sleep for `ms` milliseconds. */
const delay = (ms) => new Promise((r) => setTimeout(r, ms))

/** Build a zero-padded 63-byte Uint8Array from leading bytes. */
function buildPayload(bytes) {
  const buf = new Uint8Array(REPORT_BYTES)
  bytes.forEach((b, i) => { buf[i] = b })
  return buf
}

// ─── Report builders ──────────────────────────────────────────────────────────

/** INIT — enter config mode: [controlId=0xa1, 0x01, 0x00, ...] */
function makeInit() {
  return buildPayload([0xa1, 0x01, 0x00])
}

/** QUERY — read current mapping: [controlId, 0x11, 0x01, 0x00, ...] */
function makeQuery(controlId) {
  return buildPayload([controlId, 0x11, 0x01, 0x00])
}

/** SET (basic key) — [controlId, 0x11, 0x01, 0x01, modifier, keycode, ...] */
function makeSetKey(controlId, modifier, keycode) {
  return buildPayload([controlId, 0x11, 0x01, 0x01, modifier, keycode])
}

/**
 * SET (media key) — completely different format from basic keys.
 * Source: MacroPad KeyFunctionReport.CreateMultimedia (Legacy protocol v0):
 *   Data[0] = controlId
 *   Data[1] = KEY_TYPE_MULTIMEDIA (0x02)
 *   Data[2] = b1  (Consumer page byte 1)
 *   Data[3] = b2  (Consumer page byte 2)
 */
function makeSetMedia(controlId, b1, b2) {
  return buildPayload([controlId, KEY_TYPE_MULTIMEDIA, b1, b2])
}

/** SAVE — persist to flash: [0xaa, 0xaa, 0x00, ...] */
function makeSave() {
  return buildPayload([0xaa, 0xaa, 0x00])
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Prompt the user to pick the macro pad, open it, and return the HIDDevice
 * for the vendor-specific interface (usage_page 0xff00).
 *
 * @param {(msg: string) => void} [onInputReport] - Optional raw input log callback
 * @returns {Promise<HIDDevice>}
 */
export async function connectDevice(onInputReport) {
  const devices = await navigator.hid.requestDevice({
    filters: [{ vendorId: VENDOR_ID, productId: PRODUCT_ID }],
  })

  if (!devices.length) throw new Error('No device selected.')

  // Find the vendor config interface (0xff00) for sending reports
  const target = devices.find((d) =>
    d.collections.some((c) => c.usagePage === VENDOR_USAGE_PAGE)
  ) ?? devices[0]

  // Open ALL returned devices and listen on all of them — the keyboard
  // input reports may arrive on a different collection than the config one.
  const openedAll = await Promise.allSettled(
    devices.map(async (d) => {
      if (!d.opened) await d.open()
      if (onInputReport) {
        d.addEventListener('inputreport', (e) => {
          const bytes = new Uint8Array(e.data.buffer)
          const hex = Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join(' ')
          const usagePage = d.collections[0]?.usagePage?.toString(16) ?? '??'
          onInputReport(`📥 [usagePage=0x${usagePage} id=0x${e.reportId.toString(16).padStart(2,'0')}] ${hex}`)
        })
      }
    })
  )

  // Log any that failed to open (e.g. OS-blocked keyboard interface — that's normal)
  openedAll.forEach((r, i) => {
    if (r.status === 'rejected') {
      onInputReport?.(`⚠️ Could not open collection ${i} (${devices[i].collections[0]?.usagePage?.toString(16)}): ${r.reason?.message}`)
    }
  })

  return target
}

/**
 * Assign a single basic key (keyboard page) to a control.
 * Sequence: INIT → QUERY → SET → SAVE
 *
 * @param {HIDDevice}            device
 * @param {number}               controlId  - From CONTROLS
 * @param {number}               modifier   - From MODIFIERS
 * @param {number}               keycode    - From KEYCODES
 * @param {(msg: string) => void} log
 */
export async function assignKey(device, controlId, modifier, keycode, log) {
  const hex = (n) => '0x' + n.toString(16).padStart(2, '0')

  log(`  INIT`)
  await device.sendReport(REPORT_ID, makeInit())
  await delay(10)

  log(`  QUERY  ctrl=${hex(controlId)}`)
  await device.sendReport(REPORT_ID, makeQuery(controlId))
  await delay(10)

  log(`  SET    ctrl=${hex(controlId)} mod=${hex(modifier)} key=${hex(keycode)}`)
  await device.sendReport(REPORT_ID, makeSetKey(controlId, modifier, keycode))
  await delay(10)

  log(`  SAVE`)
  await device.sendReport(REPORT_ID, makeSave())
  await delay(10)
}

/**
 * Assign a media key (Consumer page) to a control.
 * Uses KEY_TYPE_MULTIMEDIA report format — completely different from basic keys.
 * Sequence: INIT → QUERY → SET(media) → SAVE
 *
 * @param {HIDDevice}            device
 * @param {number}               controlId  - From CONTROLS
 * @param {{ b1: number, b2: number, label: string }} mediaKey - From MEDIA_KEYS
 * @param {(msg: string) => void} log
 */
export async function assignMediaKey(device, controlId, mediaKey, log) {
  const hex = (n) => '0x' + n.toString(16).padStart(2, '0')

  log(`  INIT`)
  await device.sendReport(REPORT_ID, makeInit())
  await delay(10)

  log(`  QUERY  ctrl=${hex(controlId)}`)
  await device.sendReport(REPORT_ID, makeQuery(controlId))
  await delay(10)

  log(`  SET(media) ctrl=${hex(controlId)} b1=${hex(mediaKey.b1)} b2=${hex(mediaKey.b2)}`)
  await device.sendReport(REPORT_ID, makeSetMedia(controlId, mediaKey.b1, mediaKey.b2))
  await delay(10)

  log(`  SAVE`)
  await device.sendReport(REPORT_ID, makeSave())
  await delay(10)
}

/**
 * Save all pending assignments to the device.
 * Each assignment runs its own INIT→QUERY→SET→SAVE sequence.
 * Basic keys and media keys are dispatched to their respective functions.
 *
 * @param {HIDDevice}   device
 * @param {Record<string, { type: 'key'|'media', modifier?: number, keycode?: number, mediaKey?: object, label: string }>} assignments
 * @param {string[]}    controlNames  - Subset of assignment keys to save
 * @param {(msg:string)=>void} log
 */
export async function assignAll(device, assignments, controlNames, log) {
  const toSave = controlNames.filter(
    (name) => assignments[name] && CONTROLS[name] !== undefined
  )
  if (!toSave.length) { log('Nothing to save.'); return }

  log(`── Saving ${toSave.length} assignment(s) ──`)

  for (const name of toSave) {
    const a = assignments[name]
    const controlId = CONTROLS[name]
    log(`● ${name} → ${a.label}`)

    if (a.type === 'media') {
      await assignMediaKey(device, controlId, a.mediaKey, log)
    } else {
      await assignKey(device, controlId, a.modifier, a.keycode, log)
    }
  }

  log('── All done ──')
}

// ─── Media presets list (for UI quick-pick) ───────────────────────────────────
export const MEDIA_PRESETS = Object.entries(MEDIA_KEYS).map(([key, mk]) => ({
  type:     'media',
  label:    mk.label,
  mediaKey: mk,
  modifier: 0x00,  // unused for media, kept for uniform assignment shape
  keycode:  0x00,
}))

// ─── Key combo capture ────────────────────────────────────────────────────────

/** Browser event.key → KEYCODES name normalization. */
const KEY_ALIASES = {
  ' ':             'space',
  'arrowup':       'up',
  'arrowdown':     'down',
  'arrowleft':     'left',
  'arrowright':    'right',
  'del':           'delete',
  'esc':           'escape',
  'pageup':        'pageup',
  'pagedown':      'pagedown',
  'printscreen':   'printscreen',
  'scrolllock':    'scrolllock',
  'capslock':      'capslock',
  'insert':        'insert',
}

/** Human-readable labels for special keys. */
const KEY_LABELS = {
  up: '↑', down: '↓', left: '←', right: '→',
  enter: 'Enter', escape: 'Esc', backspace: 'Bksp',
  tab: 'Tab', space: 'Space', delete: 'Del',
  home: 'Home', end: 'End', pageup: 'PgUp', pagedown: 'PgDn',
  insert: 'Ins', capslock: 'Caps', printscreen: 'PrtSc',
  scrolllock: 'ScrLk', pause: 'Pause',
}

/**
 * Convert a browser KeyboardEvent into a basic-key assignment object.
 * Returns null for bare modifier keys or unknown keys.
 *
 * @param   {KeyboardEvent} event
 * @returns {{ type:'key', modifier:number, keycode:number, label:string } | null}
 */
export function captureKeyCombo(event) {
  if (['Control', 'Shift', 'Alt', 'Meta'].includes(event.key)) return null

  const modifier = (event.ctrlKey  ? 0x01 : 0)
                 | (event.shiftKey ? 0x02 : 0)
                 | (event.altKey   ? 0x04 : 0)
                 | (event.metaKey  ? 0x08 : 0)

  const raw     = event.key.toLowerCase()
  const keyName = KEY_ALIASES[raw] ?? raw
  const keycode = KEYCODES[keyName]
  if (!keycode) return null

  const parts = []
  if (event.ctrlKey)  parts.push('Ctrl')
  if (event.shiftKey) parts.push('Shift')
  if (event.altKey)   parts.push('Alt')
  if (event.metaKey)  parts.push('Win')

  const keyLabel = KEY_LABELS[keyName]
    ?? (event.key.length === 1 ? event.key.toUpperCase() : event.key)
  parts.push(keyLabel)

  return { type: 'key', modifier, keycode, label: parts.join('+') }
}
