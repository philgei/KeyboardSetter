// WebHID transport. Thin wrapper: open the vendor collection, send frames,
// handle disconnects and re-use already-granted devices.

import { VENDOR_ID, PRODUCT_ID, VENDOR_USAGE_PAGE, REPORT_ID, hex } from './protocol.js'

export const WEBHID_SUPPORTED = typeof navigator !== 'undefined' && 'hid' in navigator

const FILTERS = [{ vendorId: VENDOR_ID, productId: PRODUCT_ID, usagePage: VENDOR_USAGE_PAGE }]
const FRAME_GAP_MS = 15
const delay = (ms) => new Promise((r) => setTimeout(r, ms))

const isConfigInterface = (d) =>
  d.vendorId === VENDOR_ID && d.productId === PRODUCT_ID &&
  d.collections.some((c) => c.usagePage === VENDOR_USAGE_PAGE)

async function open(device, log) {
  if (!device.opened) await device.open()
  if (!device.__macropadListener) {
    device.__macropadListener = true
    device.addEventListener('inputreport', (e) => {
      log?.(`← id=${e.reportId} ${hex(new Uint8Array(e.data.buffer), 16)}`, 'rx')
    })
  }
  return device
}

/** Re-open a device the user already granted in an earlier session (no picker). */
export async function reconnectGranted(log) {
  if (!WEBHID_SUPPORTED) return null
  const devices = await navigator.hid.getDevices()
  const d = devices.find(isConfigInterface)
  return d ? open(d, log) : null
}

/** Show the browser picker. Filtering on usagePage hides the keyboard collections. */
export async function requestDevice(log) {
  const devices = await navigator.hid.requestDevice({ filters: FILTERS })
  const d = devices.find(isConfigInterface)
  if (!d) throw new Error('No configuration interface selected.')
  return open(d, log)
}

/** Send frames in order with a short gap. Throws on the first failed write. */
export async function sendFrames(device, frames, log) {
  for (const f of frames) {
    log?.(`→ ${hex(f)}`, 'tx')
    await device.sendReport(REPORT_ID, f)
    await delay(FRAME_GAP_MS)
  }
}

export function onDisconnect(cb) {
  if (!WEBHID_SUPPORTED) return () => {}
  const h = (e) => { if (isConfigInterface(e.device)) cb(e.device) }
  navigator.hid.addEventListener('disconnect', h)
  return () => navigator.hid.removeEventListener('disconnect', h)
}

export function onConnect(cb) {
  if (!WEBHID_SUPPORTED) return () => {}
  const h = (e) => { if (isConfigInterface(e.device)) cb(e.device) }
  navigator.hid.addEventListener('connect', h)
  return () => navigator.hid.removeEventListener('connect', h)
}
