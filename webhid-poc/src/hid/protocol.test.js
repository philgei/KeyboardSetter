import { describe, it, expect } from 'vitest'
import { bindingFrames, ledFrames, hex, CONTROLS } from './protocol.js'
import { stepFromEvent, stepLabel } from './keys.js'

const h = (frames) => frames.map((f) => hex(f))

describe('bindingFrames', () => {
  it('single key Ctrl+C on key 1, layer 1 matches vendor framing', () => {
    expect(h(bindingFrames('button1', 1, { type: 'key', steps: [{ mod: 0x01, code: 0x06 }] }))).toEqual([
      'a1 01 00 00 00 00 00 00', // layer select
      '01 11 01 00 01 00 00 00', // header: count 1, idx 0, first mod, keycode 0
      '01 11 01 01 01 06 00 00', // step 1
      'aa aa 00 00 00 00 00 00', // save
    ])
  })

  it('macro on knob press, layer 2, encodes layer nibble and step indices', () => {
    const f = h(bindingFrames('knob_click', 2, { type: 'key', steps: [
      { mod: 0, code: 0x0b }, { mod: 0, code: 0x0c },
    ] }))
    expect(f[0]).toBe('a1 02 00 00 00 00 00 00')
    expect(f[1]).toBe('0e 21 02 00 00 00 00 00')
    expect(f[2]).toBe('0e 21 02 01 00 0b 00 00')
    expect(f[3]).toBe('0e 21 02 02 00 0c 00 00')
    expect(f).toHaveLength(5)
  })

  it('media key carries layer nibble (old code sent bare 0x02)', () => {
    expect(h(bindingFrames('knob_cw', 1, { type: 'media', media: 'volup' }))[1])
      .toBe('0f 12 e9 00 00 00 00 00')
  })

  it('mouse wheel down with ctrl', () => {
    expect(h(bindingFrames('knob_ccw', 3, { type: 'mouse', mouse: 'wheeldown', mod: 1 }))[1])
      .toBe('0d 33 00 00 00 ff 01 00')
  })

  it('none clears binding with a zero keystroke', () => {
    expect(h(bindingFrames('button6', 1, { type: 'none' })).slice(1, 3))
      .toEqual(['06 11 01 00 00 00 00 00', '06 11 01 01 00 00 00 00'])
  })

  it('rejects >5 steps and bad layers', () => {
    const steps = Array(6).fill({ mod: 0, code: 4 })
    expect(() => bindingFrames('button1', 1, { type: 'key', steps })).toThrow()
    expect(() => bindingFrames('button1', 4, { type: 'none' })).toThrow()
  })

  it('every frame is 64 bytes', () => {
    for (const c of CONTROLS) {
      for (const f of bindingFrames(c.id, 1, { type: 'none' })) expect(f.length).toBe(64)
    }
  })
})

describe('ledFrames', () => {
  it('uses LED save opcode aa a1', () => {
    expect(h(ledFrames(1, 2))).toEqual(['b0 18 02 00 00 00 00 00', 'aa a1 00 00 00 00 00 00'])
  })
})

describe('key capture', () => {
  const ev = (code, m = {}) => ({ code, ctrlKey: false, shiftKey: false, altKey: false, metaKey: false, ...m })
  it('uses physical code, so QWERTZ Z key maps to HID Y position', () => {
    expect(stepFromEvent(ev('KeyY'))).toEqual({ mod: 0, code: 0x1c })
  })
  it('captures modifiers and labels', () => {
    const s = stepFromEvent(ev('KeyS', { ctrlKey: true, shiftKey: true }))
    expect(s).toEqual({ mod: 0x03, code: 0x16 })
    expect(stepLabel(s)).toMatch(/S$/)
  })
  it('ignores bare modifiers', () => {
    expect(stepFromEvent(ev('ShiftLeft', { shiftKey: true }))).toBeNull()
  })
  it('supports F13-F24 and numpad', () => {
    expect(stepFromEvent(ev('F13')).code).toBe(0x68)
    expect(stepFromEvent(ev('NumpadEnter')).code).toBe(0x58)
  })
})
