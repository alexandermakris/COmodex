// squawk.js — the Squawk Box: an ambient trading-floor bed.
//
// A single always-on Web Audio graph, generated entirely in code (no asset
// files, no CDN). It layers:
//   • a low "murmur" bed — filtered brown noise, low-passed and quiet, shaped
//     to feel like a distant room of voices
//   • a mid "chatter" swell — band-passed white noise breathing on a slow LFO
//   • sparse random "blips" — short phone-ring-ish transients that thicken as
//     intensity rises
// plus two one-shots:
//   • sting()  — a two-tone attention chime for breaking news
//   • hush()   — duck the whole bed to near-silence for ~1s, then recover
//
// Everything routes through a master gain that is forced to 0 whenever the
// shared sound system (sound.js) is muted. The squawk is never audible when
// the game is muted — no exceptions.
//
// Browser autoplay policy blocks AudioContext until a user gesture. start() is
// safe to call before that: the context lazily inits (starting suspended) and
// resumes on the first pointer/key event — the same pattern sound.js uses.

import { subscribeMuted } from './sound.js'

const MASTER_LEVEL = 0.5     // ambient sits well under the one-shot SFX
const MURMUR_IDLE = 0.04     // faint bed even on a dead-calm day
const MURMUR_SPAN = 0.26     // added on top at full intensity

let ctx = null
let armed = false
let running = false
let muted = false
let intensity = 0

// Graph nodes (rebuilt on each start; nulled on stop).
let masterGain = null
let hushGain = null
let murmurGain = null
let sources = []             // AudioBufferSourceNode / OscillatorNode to stop()
let blipTimer = null
let unsubscribeMuted = null

function ensureCtx() {
  if (ctx) return ctx
  if (typeof window === 'undefined') return null
  const Ctor = window.AudioContext || window.webkitAudioContext
  if (!Ctor) return null
  try { ctx = new Ctor() } catch { ctx = null }
  return ctx
}

// Resume the context on the first user gesture (browser autoplay policy).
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

function brownNoiseBuffer(c, seconds = 3) {
  const len = Math.floor(c.sampleRate * seconds)
  const buf = c.createBuffer(1, len, c.sampleRate)
  const data = buf.getChannelData(0)
  let last = 0
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1
    last = (last + 0.02 * white) / 1.02
    data[i] = last * 3.5
  }
  return buf
}

function whiteNoiseBuffer(c, seconds = 3) {
  const len = Math.floor(c.sampleRate * seconds)
  const buf = c.createBuffer(1, len, c.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1
  return buf
}

function loopSource(c, buffer) {
  const src = c.createBufferSource()
  src.buffer = buffer
  src.loop = true
  return src
}

function applyMuteGain(now) {
  if (!masterGain || !ctx) return
  const target = muted ? 0 : MASTER_LEVEL
  masterGain.gain.setTargetAtTime(target, now ?? ctx.currentTime, 0.08)
}

function build() {
  const c = ensureCtx()
  if (!c) return false

  masterGain = c.createGain()
  masterGain.gain.value = muted ? 0 : MASTER_LEVEL
  masterGain.connect(c.destination)

  // hushGain sits over the whole ambient bed (murmur + blips) so hush() can
  // duck the floor to a whisper without touching the piercing sting.
  hushGain = c.createGain()
  hushGain.gain.value = 1
  hushGain.connect(masterGain)

  murmurGain = c.createGain()
  murmurGain.gain.value = MURMUR_IDLE + MURMUR_SPAN * intensity
  murmurGain.connect(hushGain)

  // Low bed: brown noise, heavily low-passed — the distant-room floor.
  const bedSrc = loopSource(c, brownNoiseBuffer(c))
  const bedFilter = c.createBiquadFilter()
  bedFilter.type = 'lowpass'
  bedFilter.frequency.value = 480
  bedFilter.Q.value = 0.4
  const bedGain = c.createGain()
  bedGain.gain.value = 0.9
  bedSrc.connect(bedFilter); bedFilter.connect(bedGain); bedGain.connect(murmurGain)

  // Slow filter drift so the bed never sits perfectly still.
  const bedLfo = c.createOscillator()
  bedLfo.type = 'sine'
  bedLfo.frequency.value = 0.07
  const bedLfoDepth = c.createGain()
  bedLfoDepth.gain.value = 140
  bedLfo.connect(bedLfoDepth); bedLfoDepth.connect(bedFilter.frequency)

  // Chatter swell: band-passed white noise breathing on a slow LFO — the
  // rise-and-fall of a room full of half-heard voices.
  const chatSrc = loopSource(c, whiteNoiseBuffer(c))
  const chatFilter = c.createBiquadFilter()
  chatFilter.type = 'bandpass'
  chatFilter.frequency.value = 440
  chatFilter.Q.value = 0.7
  const chatGain = c.createGain()
  chatGain.gain.value = 0.18
  chatSrc.connect(chatFilter); chatFilter.connect(chatGain); chatGain.connect(murmurGain)

  const chatLfo = c.createOscillator()
  chatLfo.type = 'sine'
  chatLfo.frequency.value = 0.13
  const chatLfoDepth = c.createGain()
  chatLfoDepth.gain.value = 0.12
  chatLfo.connect(chatLfoDepth); chatLfoDepth.connect(chatGain.gain)

  bedSrc.start(); chatSrc.start(); bedLfo.start(); chatLfo.start()
  sources = [bedSrc, chatSrc, bedLfo, chatLfo]
  return true
}

// A short phone-ring-ish transient. Two warbling tones with a couple of quick
// amplitude pulses — routed through the bed so hush() and mute both catch it.
function blip() {
  if (!ctx || !hushGain || muted) return
  const now = ctx.currentTime
  const g = ctx.createGain()
  g.connect(hushGain)
  const osc1 = ctx.createOscillator()
  const osc2 = ctx.createOscillator()
  osc1.type = 'sine'; osc2.type = 'sine'
  osc1.frequency.value = 480 + Math.random() * 60
  osc2.frequency.value = 620 + Math.random() * 80
  osc1.connect(g); osc2.connect(g)
  // Two soft pulses ~ a distant double-ring.
  g.gain.setValueAtTime(0.0001, now)
  const peak = 0.05
  for (let i = 0; i < 2; i++) {
    const t = now + i * 0.14
    g.gain.exponentialRampToValueAtTime(peak, t + 0.01)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11)
  }
  osc1.start(now); osc2.start(now)
  osc1.stop(now + 0.3); osc2.stop(now + 0.3)
}

function scheduleBlip() {
  if (!running) return
  // Interval tightens as intensity rises: ~15s idle → ~2s at full tilt.
  const base = 15 - intensity * 13
  const delay = Math.max(1.4, base + (Math.random() - 0.5) * base * 0.6) * 1000
  blipTimer = setTimeout(() => {
    if (running && !muted && intensity > 0.12 && Math.random() < 0.55 + intensity * 0.4) blip()
    scheduleBlip()
  }, delay)
}

export const squawk = {
  start() {
    if (running) return
    armOnFirstGesture()
    // Subscribe first so `muted` is correct before build() sets the master gain.
    // subscribeMuted invokes the callback immediately with the live mute state;
    // applyMuteGain() no-ops until the graph exists.
    if (!unsubscribeMuted) {
      unsubscribeMuted = subscribeMuted(m => {
        muted = m
        applyMuteGain()
      })
    }
    if (!build()) return
    running = true
    scheduleBlip()
  },

  stop() {
    running = false
    if (blipTimer) { clearTimeout(blipTimer); blipTimer = null }
    if (unsubscribeMuted) { unsubscribeMuted(); unsubscribeMuted = null }
    for (const s of sources) { try { s.stop() } catch {} try { s.disconnect() } catch {} }
    sources = []
    for (const n of [murmurGain, hushGain, masterGain]) { try { n && n.disconnect() } catch {} }
    murmurGain = hushGain = masterGain = null
  },

  // 0..1 — scales murmur volume and blip density.
  setIntensity(x) {
    intensity = Math.max(0, Math.min(1, Number(x) || 0))
    if (murmurGain && ctx) {
      murmurGain.gain.setTargetAtTime(MURMUR_IDLE + MURMUR_SPAN * intensity, ctx.currentTime, 0.5)
    }
  },

  // Two-tone attention chime for breaking news. Pierces the bed (routed past
  // hushGain, straight to master) but still silenced by global mute.
  sting() {
    if (!running || !ctx || !masterGain || muted) return
    const c = ctx
    const play = (freq, at, dur) => {
      const osc = c.createOscillator()
      const g = c.createGain()
      osc.type = 'triangle'
      osc.frequency.value = freq
      osc.connect(g); g.connect(masterGain)
      g.gain.setValueAtTime(0.0001, at)
      g.gain.exponentialRampToValueAtTime(0.14, at + 0.012)
      g.gain.exponentialRampToValueAtTime(0.0001, at + dur)
      osc.start(at); osc.stop(at + dur + 0.02)
    }
    const now = c.currentTime
    play(880, now, 0.22)
    play(1180, now + 0.16, 0.34)
  },

  // Duck the whole floor to near-silence, then let it swell back over ~1s.
  hush() {
    if (!running || !ctx || !hushGain || muted) return
    const now = ctx.currentTime
    hushGain.gain.cancelScheduledValues(now)
    hushGain.gain.setValueAtTime(hushGain.gain.value, now)
    hushGain.gain.linearRampToValueAtTime(0.04, now + 0.12)
    hushGain.gain.setValueAtTime(0.04, now + 0.35)
    hushGain.gain.linearRampToValueAtTime(1, now + 1.35)
  },
}

export default squawk
