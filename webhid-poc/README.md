# 🎛️ Macro Pad Configurator (WebHID)

A browser-based configurator for the **6-button + rotary encoder macro pad** (VID `0x1189`, PID `0x8890`).
Assign keyboard shortcuts and media keys to any button or knob direction — no drivers, no software install, just Chrome.

> **100% vibe coded.** This project was built entirely through AI-assisted pair programming as a personal experiment in vibe coding. No line was typed by hand.

---

## Features

- Connect via **Chrome WebHID** — no drivers or installs needed
- Visual device layout — click any button or knob to select it
- Assign **key combos** (e.g. `Ctrl+Shift+F5`) by just pressing them
- Assign **media keys** (Play/Pause, Next/Prev Track, Vol+/Vol-/Mute) via quick-pick
- **Batch save** — queue multiple changes, send them all at once
- Assignments persist in `localStorage` between sessions
- Live **activity log** with raw HID report sniffing for debugging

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

| Step | Payload |
|------|---------|
| INIT | `[0xa1, 0x01, 0x00, ...]` |
| QUERY | `[controlId, 0x11, 0x01, 0x00, ...]` |
| SET (key) | `[controlId, 0x11, 0x01, 0x01, modifier, keycode, ...]` |
| SET (media) | `[controlId, 0x02, usageLow, usageHigh, ...]` |
| SAVE | `[0xaa, 0xaa, 0x00, ...]` |

Media keys use HID Consumer page Usage IDs (e.g. Play/Pause = `0x00CD`).

---

## Want more?

This is a minimal proof-of-concept. For a full-featured Windows application with layers, LED control, mouse buttons, and support for more device variants, check out:

**[rOzzy1987/MacroPad](https://github.com/rOzzy1987/MacroPad)** — the fleshed-out mapper this project learned its protocol from.

---

## Stack

- React 18 + Vite
- Chrome WebHID API
- Zero runtime dependencies beyond React
