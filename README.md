# 🎛️ Macro Pad Configurator (WebHID)

A browser-based configurator for the **6-button + rotary encoder macro pad** (VID `0x1189`, PID `0x8890`).
Assign keyboard shortcuts and media keys to any button or knob direction — no drivers, no software install, just Chrome.

> **100% vibe coded.** This project was built entirely through AI-assisted pair programming as a personal experiment in vibe coding. No line was typed by hand.

---

## Features

- Connect via **WebHID** (Chrome, Edge, Brave, Opera) — no drivers or installs needed
- Auto-reconnect to an already-granted pad, unplug/replug detection
- Visual device layout — click any key or knob action to edit it
- **3 layers**, each with its own bindings and backlight mode
- **Key combos** captured by physical key position (`KeyboardEvent.code`), so QWERTZ/AZERTY layouts map correctly
- **Key sequences** (up to 5 keystrokes), bare modifiers, F13–F24, numpad
- **Presets** for shortcuts the browser/OS intercepts (Win+L, Alt+Tab, Ctrl+W …)
- **Media keys** incl. Stop, **mouse** buttons and wheel (with Ctrl/Shift/Alt, e.g. Ctrl+wheel zoom)
- **Backlight modes** (off, steady, colour cycle, breathing)
- Draft vs. written diff, per-control revert, only changed bindings are sent
- Progress bar, per-item commit (a failed write never marks unsent items as saved)
- Profile **export/import** (JSON) and v1 localStorage migration
- Activity log with every sent/received frame
- Dark and light theme, keyboard-accessible controls
- Protocol unit tests (`npm test`) that pin the exact bytes

---

## Usage

```bash
cd webhid-poc
npm install
npm run dev
```

Open `http://localhost:5173` in **Chrome or Edge** (desktop only).

1. Click **Connect** and select your macro pad
2. Click any button or knob cell to select it
3. Press a key combo — or pick a media shortcut from the panel
4. Repeat for as many controls as you like
5. Click **Save to Device** to write everything to flash

---

## Browser requirement

WebHID is only available in **Chrome / Edge on desktop**, served from `localhost` or `https://`.
Firefox and Safari do not support the WebHID API.

---

## Device protocol

The device uses a vendor HID interface (`usagePage 0xff00`) for configuration.
Each assignment is a 4-step sequence sent as 64-byte output reports (Report ID `0x03`):

`T` = `(layer << 4) | type`, type 1 = key, 2 = media, 3 = mouse, 8 = LED.

| Step | Payload |
|------|---------|
| LAYER | `[0xa1, layer]` |
| KEY header | `[ctrl, T, count, 0, mod0, 0]` |
| KEY step i | `[ctrl, T, count, i, mod_i, key_i]` (i = 1..count, max 5) |
| MEDIA | `[ctrl, T, usageLow, usageHigh]` |
| MOUSE | `[ctrl, T, buttons, 0, 0, wheel, mod]` |
| LED | `[0xb0, T, mode]` then `[0xaa, 0xa1]` |
| SAVE | `[0xaa, 0xaa]` |

Controls: keys `0x01`–`0x06`, knob left/press/right `0x0d`/`0x0e`/`0x0f`.
Media keys use HID Consumer page Usage IDs (e.g. Play/Pause = `0x00CD`).

The pad has no read command, so the app shows what it last wrote from this browser.

Some `1189:8890` units use different firmware (e.g. LCTECH "LCKEY" pads with a display).
This tool targets the report-ID-3 6-key + knob variant. See
[jvspier/macropad-rebind PROTOCOL.md](https://github.com/jvspier/macropad-rebind/blob/main/docs/PROTOCOL.md).

---

## Want more?

This is a minimal proof-of-concept. For a full-featured Windows application with layers, LED control, mouse buttons, and support for more device variants, check out:

**[rOzzy1987/MacroPad](https://github.com/rOzzy1987/MacroPad)** — the fleshed-out mapper this project learned its protocol from.

---

## Stack

- React 19 + Vite 8, Vitest
- Chrome WebHID API
- Zero runtime dependencies beyond React
