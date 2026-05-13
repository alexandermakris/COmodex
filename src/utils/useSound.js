// Sound design — F14
// Pure Web Audio API — no external dependencies.
// All sounds are synthesised procedurally so there are no assets to load.
//
// Sounds:
//   playTick()         — subtle price update tick
//   playAlert()        — ascending two-tone for market events
//   playProfit()       — bright ding for profitable close
//   playLoss()         — low thud for loss close
//   playCareerDefining()— triumphant fanfare for career-defining trades

import { useRef, useCallback } from 'react'

function getCtx(ctxRef) {
  if (!ctxRef.current) {
    try {
      ctxRef.current = new (window.AudioContext || window.webkitAudioContext)()
    } catch { return null }
  }
  // Resume context if suspended (browser autoplay policy)
  if (ctxRef.current.state === 'suspended') {
    ctxRef.current.resume()
  }
  return ctxRef.current
}

function beep(ctx, freq, duration, gain = 0.18, type = 'sine', delay = 0) {
  if (!ctx) return
  const osc = ctx.createOscillator()
  const g   = ctx.createGain()
  osc.connect(g)
  g.connect(ctx.destination)
  osc.type = type
  osc.frequency.setValueAtTime(freq, ctx.currentTime + delay)
  g.gain.setValueAtTime(0, ctx.currentTime + delay)
  g.gain.linearRampToValueAtTime(gain, ctx.currentTime + delay + 0.01)
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + delay + duration)
  osc.start(ctx.currentTime + delay)
  osc.stop(ctx.currentTime + delay + duration + 0.01)
}

export function useSound() {
  const ctxRef = useRef(null)

  const playTick = useCallback(() => {
    const ctx = getCtx(ctxRef)
    beep(ctx, 880, 0.045, 0.06, 'triangle')
  }, [])

  const playAlert = useCallback(() => {
    const ctx = getCtx(ctxRef)
    beep(ctx, 523, 0.18, 0.15, 'sine', 0)
    beep(ctx, 659, 0.25, 0.18, 'sine', 0.16)
  }, [])

  const playProfit = useCallback(() => {
    const ctx = getCtx(ctxRef)
    beep(ctx, 523, 0.12, 0.15, 'sine',     0)
    beep(ctx, 659, 0.12, 0.15, 'sine',     0.10)
    beep(ctx, 784, 0.25, 0.18, 'sine',     0.20)
    beep(ctx, 1046,0.35, 0.14, 'triangle', 0.32)
  }, [])

  const playLoss = useCallback(() => {
    const ctx = getCtx(ctxRef)
    beep(ctx, 220, 0.35, 0.20, 'sawtooth', 0)
    beep(ctx, 180, 0.45, 0.15, 'sawtooth', 0.20)
  }, [])

  const playCareerDefining = useCallback(() => {
    const ctx = getCtx(ctxRef)
    // Short triumphant fanfare
    beep(ctx, 523, 0.15, 0.20, 'sine', 0)
    beep(ctx, 659, 0.15, 0.20, 'sine', 0.15)
    beep(ctx, 784, 0.15, 0.20, 'sine', 0.30)
    beep(ctx, 1046,0.40, 0.22, 'sine', 0.45)
    beep(ctx, 784, 0.15, 0.12, 'sine', 0.88)
    beep(ctx, 1046,0.60, 0.20, 'sine', 1.00)
  }, [])

  const playEvent = useCallback(() => {
    const ctx = getCtx(ctxRef)
    beep(ctx, 392, 0.20, 0.18, 'sine', 0)
    beep(ctx, 330, 0.20, 0.18, 'sine', 0.18)
    beep(ctx, 294, 0.30, 0.20, 'sine', 0.36)
  }, [])

  return { playTick, playAlert, playProfit, playLoss, playCareerDefining, playEvent }
}
