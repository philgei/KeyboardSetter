// ─── Device identity ─────────────────────────────────────────────────────────
const VENDOR_ID  = 0x1189
const PRODUCT_ID = 0x8890

// The vendor-specific usage page we must target.
// A single USB device can expose several HID "collections". Chrome surfaces
// each collection as a separate HIDDevice in the requestDevice() array.
// We pick the one with usage_page 0xff00 (the config interface).
const VENDOR_USAGE_PAGE = 0xff00

// ─── Report framing ──────────────────────────────────────────────────────────
// Every HID output report uses Report ID 0x03 and is 64 bytes on the wire.
// sendReport(reportId, data) accepts the ID separately, so `data` is always
// 63 bytes (= 64 total minus the 1-byte Report ID).
const REPORT_ID    = 0x03
const REPORT_BYTES = 63

// ─── Control IDs ─────────────────────────────────────────────────────────────
export const CONTROLS = {
  button1:    0x01,
  button2:    0x02,
  button3:    0x03,
  button4:    0x04,
  button5:    0x05,
  button6:    0x06,
  knob_cw:    0x0d,  // Clockwise rotation
  knob_ccw:   0x0e,  // Counter-clockwise rotation
  knob_click: 0x0f,  // Knob press
}

// ─── Modifier flags ───────────────────────────────────────────────────────────
export const MODIFIERS = {
  none:  0x00,
  ctrl:  0x01,
  shift: 0x02,
  alt:   0x04,
  gui:   0x08,  // Windows/Command key
}

// ─── USB HID keycodes ────────────────────────────────────────────────────────
// Standardized values from the HID spec — not ASCII codes.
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
  // Media
  mute: 0x7f, volumeup: 0x80, volumedown: 0x81,
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Sleep for `ms` milliseconds. */
const delay = (ms) => new Promise((r) => setTimeout(r, ms))

/**
 * Build a 63-byte Uint8Array payload for sendReport().
 *
 * The `bytes` argument provides the leading bytes; the rest are zero-filled.
 * Report ID (0x03) is NOT included — sendReport() takes it separately.
 *
 * Example:
 *   buildPayload([0xa1, 0x01, 0x00])
 *   → Uint8Array(63) [0xa1, 0x01, 0x00, 0x00, 0x00, ...]
 *
 * Wire frame sent to device (64 bytes total):
 *   [0x03, 0xa1, 0x01, 0x00, 0x00, ...]
 *    ^^^^   ^^^^^^^^^^^^^^^^^^^^^^^^^^^
 *  Report ID    this function's output
 */
function buildPayload(bytes) {
  const buf = new Uint8Array(REPORT_BYTES)  // zero-filled by default
  bytes.forEach((b, i) => { buf[i] = b })
  return buf
}

// ─── The four firmware commands ───────────────────────────────────────────────

/** INIT — wake up config mode. Wire: [0x03, 0xa1, 0x01, 0x00, ...zeros] */
function makeInit() {
  return buildPayload([0xa1, 0x01, 0x00])
}

/** QUERY — read current mapping for a control. Wire: [0x03, controlId, 0x11, 0x01, 0x00, ...] */
function makeQuery(controlId) {
  return buildPayload([controlId, 0x11, 0x01, 0x00])
}

/** SET — assign a key+modifier to a control. Wire: [0x03, controlId, 0x11, 0x01, 0x01, mod, key, ...] */
function makeSet(controlId, modifier, keycode) {
  return buildPayload([controlId, 0x11, 0x01, 0x01, modifier, keycode])
}

/** SAVE — persist mapping to device flash. Wire: [0x03, 0xaa, 0xaa, 0x00, ...zeros] */
function makeSave() {
  return buildPayload([0xaa, 0xaa, 0x00])
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Prompt the user to pick the macro pad, open it, and return the HIDDevice
 * for the vendor-specific interface (usage_page 0xff00).
 *
 * Why `.find()` on the array:
 *   requestDevice() returns one HIDDevice *per HID collection*, not per USB
 *   device. Our macro pad has at least two collections — the standard keyboard
 *   interface and the vendor config interface. We must use the 0xff00 one.
 *
 * @returns {Promise<HIDDevice>} An already-opened HIDDevice.
 * @throws  {Error} If the user cancels, or the 0xff00 interface isn't found.
 */
export async function connectDevice() {
  const devices = await navigator.hid.requestDevice({
    filters: [{ vendorId: VENDOR_ID, productId: PRODUCT_ID }],
  })

  if (!devices.length) {
    throw new Error('No device selected.')
  }

  // Prefer a device whose collections include our vendor usage page.
  const target = devices.find((d) =>
    d.collections.some((c) => c.usagePage === VENDOR_USAGE_PAGE)
  ) ?? devices[0]  // fallback to first if Chrome merges collections

  await target.open()
  return target
}

/**
 * Run the full INIT → QUERY → SET → SAVE sequence.
 *
 * @param {HIDDevice}          device     - Already-open HIDDevice from connectDevice()
 * @param {number}             controlId  - From CONTROLS (e.g. CONTROLS.button2)
 * @param {number}             modifier   - From MODIFIERS (e.g. MODIFIERS.none)
 * @param {number}             keycode    - From KEYCODES (e.g. KEYCODES.x)
 * @param {(msg: string)=>void} log       - Status callback for UI updates
 */
export async function assignKey(device, controlId, modifier, keycode, log) {
  const hex = (n) => '0x' + n.toString(16).padStart(2, '0')

  log('→ Sending INIT...')
  await device.sendReport(REPORT_ID, makeInit())
  await delay(10)

  log(`→ Sending QUERY for control ${hex(controlId)}...`)
  await device.sendReport(REPORT_ID, makeQuery(controlId))
  await delay(10)

  log(`→ Sending SET: control=${hex(controlId)} modifier=${hex(modifier)} keycode=${hex(keycode)}`)
  await device.sendReport(REPORT_ID, makeSet(controlId, modifier, keycode))
  await delay(10)

  log('→ Sending SAVE...')
  await device.sendReport(REPORT_ID, makeSave())

  log('✓ Done! Key assignment saved to device.')
}
