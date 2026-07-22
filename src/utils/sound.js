// sound.js — Meta-2 sound design pass.
//
// All sounds are synthesised at runtime via the Web Audio API — zero
// asset files, zero CDN, instant startup. The library is intentionally
// tiny and tasteful: short, low-volume blips that punctuate moments
// rather than score them. Default volume is gentle; user can mute.
//
// Public API:
//   sfx.tradeOpen() / sfx.tradeClose() / sfx.profit() / sfx.loss()
//   sfx.dayTick() / sfx.achievement() / sfx.modalSpring()
//   sfx.error()     / sfx.streakUp()   / sfx.click()    / sfx.cinematic()
//   sfx.setMuted(bool) / sfx.isMuted() / sfx.toggleMuted()
//
// Browsers require a user gesture before AudioContext can produce sound.
// The first interaction (any click) resumes the context if it was
// suspended at construction time.

const MUTE_KEY = 'commodex_sound_muted_v1'

let ctx = null
let masterGain = null
let muted = false
let armed = false

// Mute subscribers — lets the ambient layer (squawk.js) go silent the instant
// the global mute flips, without polling.
const muteListeners = new Set()

export function subscribeMuted(fn) {
  muteListeners.add(fn)
  try { fn(muted) } catch {}
  return () => muteListeners.delete(fn)
}

function notifyMuted() {
  muteListeners.forEach(fn => { try { fn(muted) } catch {} })
}

function readMuted() {
  try { return localStorage.getItem(MUTE_KEY) === '1' } catch { return false }
}

function writeMuted(v) {
  try { localStorage.setItem(MUTE_KEY, v ? '1' : '0') } catch {}
}

muted = readMuted()

function ensureCtx() {
  if (ctx) return ctx
  if (typeof window === 'undefined') return null
  const Ctor = window.AudioContext || window.webkitAudioContext
  if (!Ctor) return null
  try {
    ctx = new Ctor()
    masterGain = ctx.createGain()
    masterGain.gain.value = 0.22  // gentle by default
    masterGain.connect(ctx.destination)
  } catch {
    ctx = null
  }
  return ctx
}

// Resume context on first user gesture (browser autoplay policy).
function armOnFirstGesture() {
  if (armed || typeof window === 'undefined') return
  armed = true
  const resume = () => {
    const c = ensureCtx()
    if (c && c.state === 'suspended') c.resume().catch(() => {})
    window.removeEventListener('pointerdown', resume)
    window.removeEventListener('keydown', resume)
  }
  window.addEventListener('pointerdown', resume, { once: true })
  window.addEventListener('keydown', resume, { once: true })
}

armOnFirstGesture()

// Play a single tone with a quick attack + decay envelope.
function tone({ freq, dur = 0.12, type = 'sine', vol = 1, attack = 0.005, release = 0.08 }) {
  if (muted) return
  const c = ensureCtx()
  if (!c || c.state === 'suspended') return

  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = type
  osc.frequency.value = freq

  const now = c.currentTime
  gain.gain.setValueAtTime(0, now)
  gain.gain.linearRampToValueAtTime(vol, now + attack)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + dur + release)

  osc.connect(gain)
  gain.connect(masterGain)
  osc.start(now)
  osc.stop(now + dur + release + 0.02)
}

// Two-note chirp.
function chirp({ f1, f2, dur = 0.15, type = 'sine', vol = 1 }) {
  if (muted) return
  const c = ensureCtx()
  if (!c || c.state === 'suspended') return

  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = type

  const now = c.currentTime
  osc.frequency.setValueAtTime(f1, now)
  osc.frequency.exponentialRampToValueAtTime(f2, now + dur)

  gain.gain.setValueAtTime(0, now)
  gain.gain.linearRampToValueAtTime(vol, now + 0.008)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + dur + 0.06)

  osc.connect(gain)
  gain.connect(masterGain)
  osc.start(now)
  osc.stop(now + dur + 0.08)
}

// Three-note arpeggio (achievement / celebration).
function arpeggio(freqs, { dur = 0.09, gap = 0.04, type = 'triangle', vol = 1 } = {}) {
  freqs.forEach((f, i) => {
    setTimeout(() => tone({ freq: f, dur, type, vol }), i * (dur + gap) * 1000)
  })
}

export const sfx = {
  // Opening a trade: a confident upward chirp.
  tradeOpen() {
    chirp({ f1: 520, f2: 760, dur: 0.13, type: 'sine', vol: 0.7 })
  },

  // Closing a trade — neutral confirmation, profit/loss tints separately.
  tradeClose() {
    tone({ freq: 480, dur: 0.1, type: 'sine', vol: 0.7 })
  },

  // Profitable close: bright two-note rise.
  profit() {
    chirp({ f1: 660, f2: 990, dur: 0.18, type: 'triangle', vol: 0.85 })
  },

  // Losing close: muted descending tone.
  loss() {
    chirp({ f1: 380, f2: 260, dur: 0.22, type: 'sine', vol: 0.6 })
  },

  // Day-tick: subtle metronome blip.
  dayTick() {
    tone({ freq: 880, dur: 0.04, type: 'sine', vol: 0.32, release: 0.04 })
  },

  // Achievement / milestone unlock: 3-note arpeggio.
  achievement() {
    arpeggio([523.25, 659.25, 783.99], { dur: 0.1, gap: 0.04, type: 'triangle', vol: 0.85 })
  },

  // Modal / cinematic spring open: warm low pad.
  modalSpring() {
    tone({ freq: 260, dur: 0.18, type: 'sine', vol: 0.55, attack: 0.02, release: 0.18 })
  },

  // Error / blocked action: short low pulse.
  error() {
    tone({ freq: 180, dur: 0.12, type: 'square', vol: 0.5 })
  },

  // Streak advanced: ascending two-note ping.
  streakUp() {
    arpeggio([660, 880], { dur: 0.07, gap: 0.02, type: 'sine', vol: 0.8 })
  },

  // Cinematic / big-moment hit: deep, soft bell.
  cinematic() {
    tone({ freq: 220, dur: 0.5, type: 'sine', vol: 0.4, attack: 0.03, release: 0.5 })
    setTimeout(() => tone({ freq: 330, dur: 0.4, type: 'sine', vol: 0.32, attack: 0.03, release: 0.4 }), 60)
  },

  // Generic interactive click. Very quiet on purpose.
  click() {
    tone({ freq: 1200, dur: 0.025, type: 'sine', vol: 0.22, release: 0.03 })
  },

  // ─── Settings ─────────────────────────────────────────────────────────────

  setMuted(v) {
    muted = !!v
    writeMuted(muted)
    notifyMuted()
  },
  isMuted() { return muted },
  toggleMuted() {
    muted = !muted
    writeMuted(muted)
    notifyMuted()
    return muted
  },
}

export default sfx
