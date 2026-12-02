import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CONTROLS, CONTROL_BY_ID, LAYERS, LED_MODES, bindingFrames, ledFrames } from './hid/protocol.js'
import { WEBHID_SUPPORTED, reconnectGranted, requestDevice, sendFrames, onConnect, onDisconnect } from './hid/device.js'
import { stepFromEvent } from './hid/keys.js'
import { actionLabel, loadProfile, storeProfile, sameAction, validateProfile, emptyProfile } from './profile.js'
import { Pad } from './components/Pad.jsx'
import { Editor } from './components/Editor.jsx'
import { Log } from './components/Log.jsx'

const clone = (o) => structuredClone(o)

export default function App() {
  const [device, setDevice] = useState(null)
  const [busy, setBusy] = useState(null) // null | { done, total }
  const [written, setWritten] = useState(loadProfile) // what we last wrote to the pad
  const [draft, setDraft] = useState(() => clone(written))
  const [layer, setLayer] = useState(1)
  const [selected, setSelected] = useState('button1')
  const [logs, setLogs] = useState([])
  const [toast, setToast] = useState(null)
  const [testHit, setTestHit] = useState(null)
  const recordingRef = useRef(false)

  const log = useCallback((msg, kind = 'info') => {
    setLogs((l) => [...l.slice(-499), { t: new Date().toLocaleTimeString(), msg, kind }])
  }, [])
  const notify = useCallback((msg, kind = 'ok') => {
    setToast({ msg, kind, id: Date.now() })
  }, [])
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 4000); return () => clearTimeout(t) }, [toast])

  // ── Device lifecycle ───────────────────────────────────────────────────────
  useEffect(() => {
    reconnectGranted(log).then((d) => { if (d) { setDevice(d); log(`Reconnected ${d.productName || 'macro pad'}`) } }).catch(() => {})
    const offD = onDisconnect(() => { setDevice(null); setBusy(null); log('Device unplugged', 'warn'); notify('Macro pad unplugged', 'warn') })
    const offC = onConnect(async () => {
      const d = await reconnectGranted(log).catch(() => null)
      if (d) { setDevice(d); log('Device plugged in again'); notify('Macro pad reconnected') }
    })
    return () => { offD(); offC() }
  }, [log, notify])

  const connect = async () => {
    try {
      const d = await requestDevice(log)
      setDevice(d)
      log(`Connected ${d.productName || 'macro pad'} (1189:8890)`)
    } catch (e) {
      if (e.name !== 'NotFoundError') { log(`Connect failed: ${e.message}`, 'err'); notify(e.message, 'err') }
    }
  }
  const disconnect = async () => { try { await device?.close() } catch { /* gone */ } setDevice(null); log('Closed') }

  // ── Diff draft vs written ──────────────────────────────────────────────────
  const changes = useMemo(() => {
    const out = []
    for (const l of LAYERS) {
      for (const c of CONTROLS) {
        const a = draft.layers[l][c.id], b = written.layers[l][c.id]
        if (a && !sameAction(a, b)) out.push({ kind: 'bind', layer: l, control: c.id, action: a })
      }
      if (draft.led[l] !== undefined && draft.led[l] !== written.led[l]) out.push({ kind: 'led', layer: l, mode: draft.led[l] })
    }
    return out
  }, [draft, written])
  const dirtyIds = useMemo(() => new Set(changes.filter((c) => c.layer === layer && c.kind === 'bind').map((c) => c.control)), [changes, layer])
  const dirtyLayers = useMemo(() => new Set(changes.map((c) => c.layer)), [changes])

  useEffect(() => {
    if (!changes.length) return
    const h = (e) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', h)
    return () => window.removeEventListener('beforeunload', h)
  }, [changes.length])

  // ── Editing ────────────────────────────────────────────────────────────────
  const setAction = (action) => setDraft((d) => { const n = clone(d); n.layers[layer][selected] = action; return n })
  const revert = () => setDraft((d) => {
    const n = clone(d); const w = written.layers[layer][selected]
    if (w) n.layers[layer][selected] = clone(w); else delete n.layers[layer][selected]
    return n
  })
  const setLed = (mode) => setDraft((d) => { const n = clone(d); n.led[layer] = mode; return n })
  const discard = () => setDraft(clone(written))

  // ── Write ──────────────────────────────────────────────────────────────────
  const write = async (only) => {
    const list = only ?? changes
    if (!device || busy || !list.length) return
    setBusy({ done: 0, total: list.length })
    let ok = 0
    try {
      for (const ch of list) {
        if (ch.kind === 'led') {
          log(`LED layer ${ch.layer} → ${LED_MODES.find((m) => m.mode === ch.mode)?.label}`)
          await sendFrames(device, ledFrames(ch.layer, ch.mode), log)
        } else {
          log(`L${ch.layer} ${CONTROL_BY_ID[ch.control].label} → ${actionLabel(ch.action)}`)
          await sendFrames(device, bindingFrames(ch.control, ch.layer, ch.action), log)
        }
        // Commit each item as soon as it is written, so a mid-way failure keeps an honest state.
        setWritten((w) => {
          const n = clone(w)
          if (ch.kind === 'led') n.led[ch.layer] = ch.mode; else n.layers[ch.layer][ch.control] = clone(ch.action)
          storeProfile(n); return n
        })
        ok++
        setBusy({ done: ok, total: list.length })
      }
      notify(`Wrote ${ok} change${ok === 1 ? '' : 's'} to the pad`)
    } catch (e) {
      log(`Write failed after ${ok}/${list.length}: ${e.message}`, 'err')
      notify(`Write failed: ${e.message}. On Chrome, try Edge if writes are blocked.`, 'err')
    } finally {
      setBusy(null)
    }
  }

  // ── Import / export ────────────────────────────────────────────────────────
  const exportProfile = () => {
    const blob = new Blob([JSON.stringify(draft, null, 2)], { type: 'application/json' })
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: 'macropad-profile.json' })
    a.click(); URL.revokeObjectURL(a.href)
  }
  const importProfile = async (file) => {
    try { setDraft(validateProfile(JSON.parse(await file.text()))); notify('Profile loaded — review and write to the pad') }
    catch (e) { notify(`Import failed: ${e.message}`, 'err') }
  }
  const resetAll = () => {
    if (!confirm('Forget the stored state? The pad itself is not changed.')) return
    const e = emptyProfile(); setWritten(e); setDraft(clone(e)); storeProfile(e)
  }

  // ── Test mode: show what the pad sends while nothing is being recorded ──────
  useEffect(() => {
    const h = (e) => {
      if (recordingRef.current || ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return
      const s = stepFromEvent(e); if (!s) return
      const hit = CONTROLS.find((c) => {
        const a = written.layers[layer][c.id]
        return a?.type === 'key' && a.steps.length === 1 && a.steps[0].code === s.code && a.steps[0].mod === s.mod
      })
      if (hit) { setTestHit(hit.id); setTimeout(() => setTestHit(null), 400) }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [written, layer])

  if (!WEBHID_SUPPORTED) {
    return (
      <main className="unsupported">
        <h1>WebHID is not available</h1>
        <p>Open this page in <b>Chrome, Edge, Brave or Opera</b> on desktop. Firefox and Safari do not support WebHID.</p>
      </main>
    )
  }

  const current = draft.layers[layer][selected]
  return (
    <div className="app">
      <header className="top">
        <div className="brand"><span className="logo">▦</span> Macro Pad Configurator <small>1189:8890 · 6 keys + knob</small></div>
        <div className="top-right">
          <span className={`status ${device ? 'on' : ''}`}>{device ? (device.productName || 'Connected') : 'Not connected'}</span>
          {device
            ? <button className="btn ghost" onClick={disconnect} disabled={!!busy}>Disconnect</button>
            : <button className="btn primary" onClick={connect}>Connect pad</button>}
        </div>
      </header>

      <nav className="layers" aria-label="Layer">
        {LAYERS.map((l) => (
          <button key={l} className={`tab ${l === layer ? 'active' : ''}`} onClick={() => setLayer(l)}>
            Layer {l}{dirtyLayers.has(l) && <i className="dot" aria-label="unsaved" />}
          </button>
        ))}
        <span className="hint">Switch layers on the pad with its layer key (if your unit has one).</span>
      </nav>

      <main className="grid">
        <section className="card">
          <Pad layer={draft.layers[layer]} selected={selected} onSelect={setSelected} dirty={dirtyIds} hit={testHit} />
          <div className={`led ${draft.led[layer] !== undefined && draft.led[layer] !== written.led[layer] ? 'dirty' : ''}`}>
            <label htmlFor="led">Backlight (layer {layer})</label>
            <select id="led" value={draft.led[layer] ?? ''} onChange={(e) => setLed(Number(e.target.value))}>
              <option value="" disabled>Unchanged</option>
              {LED_MODES.map((m) => <option key={m.mode} value={m.mode}>{m.label}</option>)}
            </select>
          </div>
          <p className="muted small">Press a key on the pad: if it matches a stored single-key binding, the key flashes.</p>
        </section>

        <section className="card">
          <Editor
            key={`${layer}-${selected}`}
            control={CONTROL_BY_ID[selected]}
            layer={layer}
            action={current}
            dirty={dirtyIds.has(selected)}
            written={written.layers[layer][selected]}
            onChange={setAction}
            onRevert={revert}
            recordingRef={recordingRef}
          />
        </section>
      </main>

      <footer className={`savebar ${changes.length ? 'show' : ''}`}>
        <span>{busy ? `Writing ${busy.done}/${busy.total}…` : `${changes.length} unsaved change${changes.length === 1 ? '' : 's'}`}</span>
        {busy && <progress max={busy.total} value={busy.done} />}
        <div className="spacer" />
        <button className="btn ghost" onClick={discard} disabled={!changes.length || !!busy}>Discard</button>
        <button className="btn primary" onClick={() => write()} disabled={!device || !changes.length || !!busy}
          title={device ? '' : 'Connect the pad first'}>Write to pad</button>
      </footer>

      <section className="tools">
        <button className="btn ghost" onClick={exportProfile}>Export profile</button>
        <label className="btn ghost">Import profile<input type="file" accept="application/json" hidden onChange={(e) => e.target.files[0] && importProfile(e.target.files[0])} /></label>
        <button className="btn ghost" onClick={() => write(CONTROLS.flatMap((c) => LAYERS.map((l) => draft.layers[l][c.id] && { kind: 'bind', layer: l, control: c.id, action: draft.layers[l][c.id] })).filter(Boolean))}
          disabled={!device || !!busy} title="Re-send every binding, e.g. after using another tool">Write all again</button>
        <button className="btn ghost danger" onClick={resetAll}>Forget stored state</button>
      </section>

      <Log logs={logs} onClear={() => setLogs([])} />

      <p className="muted small foot">
        The pad cannot report its current bindings, so this page shows what it last wrote from this browser.
        Protocol from <a href="https://github.com/rOzzy1987/MacroPad">rOzzy1987/MacroPad</a> and <a href="https://github.com/jgt87/Macropad">jgt87/Macropad</a>. Vibe coded.
      </p>

      {toast && <div className={`toast ${toast.kind}`} role="status">{toast.msg}</div>}
    </div>
  )
}
