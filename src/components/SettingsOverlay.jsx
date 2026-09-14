// SettingsOverlay.jsx — one settings surface for the whole app.
//
// Audio, display, accessibility, gameplay, data. It is an overlay rather than
// a Career Mode screen because none of it belongs to a career: muting sound
// or turning on reduced motion is an app preference, and burying it inside one
// mode meant the sound toggle was implemented twice — once on the main menu,
// once in the career drawer — with no other setting reachable at all.
//
// Preferences are localStorage-only and applied as attributes on <html>, so
// CSS can respond without a React dependency.

import React, { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { sfx } from '../utils/sound.js'
import { RefIcon, ref } from './shared/RefKit.jsx'
import { scopedKeysInUse } from '../state/saveScope.js'

const KEY = 'commodex_prefs'

const DEFAULTS = {
  reducedMotion: false,
  largerText: false,
  highContrast: false,
  confirmTrades: true,
  showGlossary: true,
}

function loadPrefs() {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? { ...DEFAULTS, ...JSON.parse(raw) } : { ...DEFAULTS }
  } catch {
    return { ...DEFAULTS }
  }
}

function savePrefs(p) {
  try { localStorage.setItem(KEY, JSON.stringify(p)) } catch {}
  applyPrefs(p)
  return p
}

/** Reflect preferences onto <html> so stylesheets can react to them. */
export function applyPrefs(p = loadPrefs()) {
  const el = document.documentElement
  el.dataset.reducedMotion = p.reducedMotion ? 'on' : 'off'
  el.dataset.largerText = p.largerText ? 'on' : 'off'
  el.dataset.highContrast = p.highContrast ? 'on' : 'off'
}

function Toggle({ label, hint, on, onChange }) {
  return (
    <button onClick={() => { sfx.click(); onChange(!on) }}
      className="w-full flex items-start text-left"
      style={{ padding: '14px 0', borderBottom: '1px solid rgba(255,255,255,0.06)', gap: 16 }}>
      <span className="flex-1 min-w-0">
        <span className="block" style={{ fontSize: 14, color: '#EFEFEB' }}>{label}</span>
        {hint && <span className="block" style={{ fontSize: 12.5, color: '#85858A', marginTop: 4 }}>{hint}</span>}
      </span>
      <span className="flex-shrink-0 rounded-full" style={{
        width: 40, height: 22, marginTop: 1, padding: 2,
        background: on ? 'rgba(238,183,101,0.85)' : 'rgba(255,255,255,0.13)',
        transition: 'background 140ms',
      }}>
        <span className="block rounded-full" style={{
          width: 18, height: 18, background: on ? '#0A0E14' : '#8C8C90',
          transform: `translateX(${on ? 18 : 0}px)`, transition: 'transform 140ms',
        }} />
      </span>
    </button>
  )
}

function Group({ title, children }) {
  return (
    <section style={{ marginBottom: 30 }}>
      <div style={{ fontSize: 11.5, fontWeight: 600, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#85858A', marginBottom: 4 }}>
        {title}
      </div>
      <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>{children}</div>
    </section>
  )
}

export default function SettingsOverlay({ open, onClose }) {
  const [prefs, setPrefs] = useState(loadPrefs)
  const [soundOn, setSoundOn] = useState(() => !sfx.isMuted())

  const set = (k, v) => setPrefs(p => savePrefs({ ...p, [k]: v }))

  useEffect(() => { applyPrefs(prefs) }, [])
  useEffect(() => {
    if (!open) return
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  // Clears THIS account's careers and records, not the whole device. It used
  // to call localStorage.clear(), which on a shared machine wiped every other
  // account's saves along with your own.
  const wipe = () => {
    if (!window.confirm('Delete every career and achievement saved for this account? This cannot be undone.')) return
    try { for (const k of scopedKeysInUse()) localStorage.removeItem(k) } catch {}
    window.location.reload()
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-[90] flex justify-end"
          style={{ background: 'rgba(2,6,10,0.72)' }}
          onClick={onClose}
        >
          <motion.div
            initial={{ x: 40 }} animate={{ x: 0 }} exit={{ x: 40 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            onClick={e => e.stopPropagation()}
            className="h-full overflow-y-auto"
            style={{
              width: 430, maxWidth: '100%', background: '#081019',
              borderLeft: '1px solid rgba(255,255,255,0.08)', padding: '26px 30px 60px',
            }}
          >
            <div className="flex items-center justify-between" style={{ marginBottom: 30 }}>
              <span style={{ fontFamily: ref.serif, fontSize: 26, fontWeight: 600, color: '#FCFBFA' }}>Settings</span>
              <button onClick={onClose} title="Close" style={{ color: '#A6A5A9' }}>
                <RefIcon name="close" size={20} stroke={1.7} />
              </button>
            </div>

            <Group title="Audio">
              <Toggle label="Sound" hint="Blips on trades, days and moments."
                on={soundOn}
                onChange={() => { const m = sfx.toggleMuted(); setSoundOn(!m) }} />
            </Group>

            <Group title="Display">
              <Toggle label="Reduced motion" hint="Fewer transitions and no page-level animation."
                on={prefs.reducedMotion} onChange={v => set('reducedMotion', v)} />
              <Toggle label="Larger text" hint="Raises the base type size across the app."
                on={prefs.largerText} onChange={v => set('largerText', v)} />
            </Group>

            <Group title="Accessibility">
              <Toggle label="Higher contrast" hint="Stronger separators and brighter secondary text."
                on={prefs.highContrast} onChange={v => set('highContrast', v)} />
            </Group>

            <Group title="Gameplay">
              <Toggle label="Confirm before trading" hint="Ask once before a position is opened."
                on={prefs.confirmTrades} onChange={v => set('confirmTrades', v)} />
              <Toggle label="Explain financial terms" hint="Underline jargon and define it on hover."
                on={prefs.showGlossary} onChange={v => set('showGlossary', v)} />
            </Group>

            <Group title="Data">
              <button onClick={wipe} className="w-full text-left"
                style={{ padding: '14px 0', fontSize: 14, color: '#E0564C' }}>
                Delete all local data
                <span className="block" style={{ fontSize: 12.5, color: '#85858A', marginTop: 4 }}>
                  Careers, achievements and preferences on this device.
                </span>
              </button>
            </Group>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
