// Map KeyboardEvent.code (physical key position) to USB HID keyboard usages.
// event.code is layout-independent, so a German QWERTZ "Z" key is captured as
// the physical key the pad will send — the old event.key mapping swapped Y/Z
// and dropped umlauts and other non-ASCII keys.

import { MOD, modLabel } from './protocol.js'

const CODE_TO_USAGE = {}
const LABEL = {}

const add = (code, usage, label) => { CODE_TO_USAGE[code] = usage; LABEL[usage] = label }

'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').forEach((ch, i) => add(`Key${ch}`, 0x04 + i, ch))
'1234567890'.split('').forEach((ch, i) => add(`Digit${ch}`, 0x1e + i, ch))
for (let i = 1; i <= 12; i++) add(`F${i}`, 0x3a + i - 1, `F${i}`)
for (let i = 13; i <= 24; i++) add(`F${i}`, 0x68 + i - 13, `F${i}`)

;[
  ['Enter', 0x28, 'Enter'], ['Escape', 0x29, 'Esc'], ['Backspace', 0x2a, 'Backspace'],
  ['Tab', 0x2b, 'Tab'], ['Space', 0x2c, 'Space'], ['Minus', 0x2d, '-'],
  ['Equal', 0x2e, '='], ['BracketLeft', 0x2f, '['], ['BracketRight', 0x30, ']'],
  ['Backslash', 0x31, '\\'], ['IntlHash', 0x32, '#'], ['Semicolon', 0x33, ';'],
  ['Quote', 0x34, "'"], ['Backquote', 0x35, '`'], ['Comma', 0x36, ','],
  ['Period', 0x37, '.'], ['Slash', 0x38, '/'], ['CapsLock', 0x39, 'Caps'],
  ['PrintScreen', 0x46, 'PrtSc'], ['ScrollLock', 0x47, 'ScrLk'], ['Pause', 0x48, 'Pause'],
  ['Insert', 0x49, 'Ins'], ['Home', 0x4a, 'Home'], ['PageUp', 0x4b, 'PgUp'],
  ['Delete', 0x4c, 'Del'], ['End', 0x4d, 'End'], ['PageDown', 0x4e, 'PgDn'],
  ['ArrowRight', 0x4f, '→'], ['ArrowLeft', 0x50, '←'], ['ArrowDown', 0x51, '↓'],
  ['ArrowUp', 0x52, '↑'], ['NumLock', 0x53, 'NumLk'], ['NumpadDivide', 0x54, 'Num /'],
  ['NumpadMultiply', 0x55, 'Num *'], ['NumpadSubtract', 0x56, 'Num -'],
  ['NumpadAdd', 0x57, 'Num +'], ['NumpadEnter', 0x58, 'Num Enter'],
  ['Numpad1', 0x59, 'Num 1'], ['Numpad2', 0x5a, 'Num 2'], ['Numpad3', 0x5b, 'Num 3'],
  ['Numpad4', 0x5c, 'Num 4'], ['Numpad5', 0x5d, 'Num 5'], ['Numpad6', 0x5e, 'Num 6'],
  ['Numpad7', 0x5f, 'Num 7'], ['Numpad8', 0x60, 'Num 8'], ['Numpad9', 0x61, 'Num 9'],
  ['Numpad0', 0x62, 'Num 0'], ['NumpadDecimal', 0x63, 'Num .'],
  ['IntlBackslash', 0x64, '<'], ['ContextMenu', 0x65, 'Menu'],
].forEach(([c, u, l]) => add(c, u, l))

const MODIFIER_CODES = new Set([
  'ControlLeft', 'ControlRight', 'ShiftLeft', 'ShiftRight',
  'AltLeft', 'AltRight', 'MetaLeft', 'MetaRight', 'OSLeft', 'OSRight',
])

export const IS_MAC = typeof navigator !== 'undefined' && /Mac/i.test(navigator.platform || navigator.userAgent)

/** KeyboardEvent → { mod, code } or null (bare modifier / unknown key). */
export function stepFromEvent(e) {
  if (MODIFIER_CODES.has(e.code)) return null
  const code = CODE_TO_USAGE[e.code]
  if (!code) return null
  const mod = (e.ctrlKey ? MOD.ctrl : 0) | (e.shiftKey ? MOD.shift : 0)
            | (e.altKey ? MOD.alt : 0) | (e.metaKey ? MOD.gui : 0)
  return { mod, code }
}

/**
 * A bare modifier press (e.g. only Ctrl) as its own step, so users can bind
 * plain modifiers. HID usages 0xE0..0xE7.
 */
export function modifierOnlyStep(e) {
  const map = { ControlLeft: 0xe0, ShiftLeft: 0xe1, AltLeft: 0xe2, MetaLeft: 0xe3,
                ControlRight: 0xe4, ShiftRight: 0xe5, AltRight: 0xe6, MetaRight: 0xe7 }
  const code = map[e.code]
  return code ? { mod: 0, code } : null
}

const MOD_ONLY_LABEL = { 0xe0: 'Ctrl', 0xe1: 'Shift', 0xe2: 'Alt', 0xe3: 'Win',
                         0xe4: 'RCtrl', 0xe5: 'RShift', 0xe6: 'AltGr', 0xe7: 'RWin' }

export function stepLabel({ mod, code }) {
  const key = LABEL[code] ?? MOD_ONLY_LABEL[code] ?? `0x${code.toString(16)}`
  return [...modLabel(mod, IS_MAC), key].join(IS_MAC ? '' : '+')
}

export const usageForCode = (c) => CODE_TO_USAGE[c]
