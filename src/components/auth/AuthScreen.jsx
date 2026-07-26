// AuthScreen.jsx
// The unauthenticated wall. Magic link primary, password fallback.
// Sign-up is required from first launch — there is no anonymous play.
//
// Meta-1: visual sweep — routes all hex/font literals through tokens.js
// so the design system stays single-source.

import React, { useEffect, useState } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { useAuth } from '../../state/authContext.jsx'
import {
  gold, surface, text as ink, status as st, type as type_,
  cls, radius, motion as motionTokens,
} from '../../styles/tokens.js'

const TABS = [
  { id: 'magic', label: 'Magic link' },
  { id: 'password', label: 'Password' },
]

function Spinner() {
  return (
    <span
      className="inline-block w-3.5 h-3.5 rounded-full border-2 animate-spin align-[-2px]"
      style={{
        borderColor: gold.edge,
        borderTopColor: gold.base,
      }}
      aria-label="Working"
    />
  )
}

function FieldLabel({ children }) {
  return (
    <div
      className="mb-1.5"
      style={{
        color: ink.faint,
        fontFamily: type_.mono,
        fontSize: 10,
        letterSpacing: '0.18em',
        textTransform: 'uppercase',
      }}
    >
      {children}
    </div>
  )
}

// Shared quiet-link recipe: CSS transition-colors, no JS style mutation.
// Colors are the ink.faint / gold.base token values, spelled out because
// Tailwind's arbitrary-value classes need literals rather than JS refs.
const linkCls = 'transition-colors duration-200 text-[#8899AA] hover:text-[#C8A84B]'

export default function AuthScreen() {
  const { signInWithMagicLink, signInWithPassword, signUpWithPassword, resetPassword } = useAuth()
  const reducedMotion = useReducedMotion()
  const [tab, setTab] = useState('magic')
  const [mode, setMode] = useState('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [magicSentTo, setMagicSentTo] = useState('')
  const [resetSentTo, setResetSentTo] = useState('')

  // Invite bridge: Supabase's magic-link/password redirect strips the query
  // string, so a `?join=CODE` invite would be lost across the email round-trip.
  // Stash it unconditionally on mount — before any auth call fires — so it
  // survives to the post-auth invite-detection in App.jsx even if the user
  // takes their time signing in.
  useEffect(() => {
    try {
      const join = new URLSearchParams(window.location.search).get('join')
      if (join) localStorage.setItem('commodex_pending_invite', join)
    } catch {}
  }, [])

  const startGuidedDemo = () => {
    // No account needed: ?demo=1 is read at the top-level auth gate
    // (App.jsx AppInner) and bypasses the wall. Full reload so the gate
    // re-evaluates.
    window.location.href = `${window.location.pathname}?demo=1`
  }

  const switchTab = (id) => {
    if (busy) return
    setTab(id)
    setErr('')
    setMagicSentTo('')
    setResetSentTo('')
  }

  const onMagicSubmit = async (e) => {
    e.preventDefault()
    setErr('')
    if (!email) { setErr('Enter your email.'); return }
    setBusy(true)
    const { error } = await signInWithMagicLink(email.trim())
    setBusy(false)
    if (error) { setErr(error.message || 'Could not send the link. Try again.'); return }
    setMagicSentTo(email.trim())
  }

  const onPasswordSubmit = async (e) => {
    e.preventDefault()
    setErr('')
    if (!email || !password) { setErr('Email and password required.'); return }
    if (mode === 'signup') {
      if (password.length < 8) { setErr('Password must be at least 8 characters.'); return }
      if (password !== confirm) { setErr('Passwords do not match.'); return }
    }
    setBusy(true)
    const fn = mode === 'signup' ? signUpWithPassword : signInWithPassword
    const { error } = await fn(email.trim(), password)
    setBusy(false)
    if (error) { setErr(error.message || 'Authentication failed.'); return }
  }

  const onForgotPassword = async () => {
    setErr('')
    if (!email) { setErr('Enter your email first — the reset link needs somewhere to go.'); return }
    setBusy(true)
    const { error } = await resetPassword(email.trim())
    setBusy(false)
    if (error) { setErr(error.message || 'Could not send the reset link. Try again.'); return }
    setResetSentTo(email.trim())
  }

  // Card entrance: tokens.js `fadeUp` preset, collapsed to an instant
  // no-op state under prefers-reduced-motion instead of animating.
  const cardEntrance = reducedMotion
    ? { initial: false, animate: { opacity: 1, y: 0 } }
    : motionTokens.fadeUp

  // Tab crossfade: tokens.js `slideSwap` preset, degraded to a plain
  // opacity fade (no travel) under prefers-reduced-motion.
  const tabMotion = (dir) => (reducedMotion
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.12 } }
    : motionTokens.slideSwap(dir))

  return (
    <div
      className="relative min-h-screen flex flex-col items-center justify-center px-5 py-10 overflow-hidden"
      style={{ background: surface.deep, color: ink.hi }}
    >
      {/* Ambient field-glow — VISUAL_DIRECTION's signature move, reserved
          here for the front door's ceremonial register. Gradient stops
          share gold.faint / gold.glow's underlying RGB triplet
          (200,168,75); the outer stop dilutes further than gold.faint's
          own 0.08 alpha so the falloff stays soft — "subtle enough to
          miss until it's gone." Drifts via the `authFieldDrift` keyframe
          in index.css, which disables itself under prefers-reduced-motion. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <div
          className="auth-field-glow absolute left-1/2 top-1/2 w-[900px] h-[900px]"
          style={{
            background: `radial-gradient(closest-side, ${gold.faint} 0%, rgba(200,168,75,0.04) 45%, transparent 72%)`,
          }}
        />
      </div>

      <div className="relative z-10 flex flex-col items-center w-full">
      {/* Wordmark */}
      <div className="mb-10 flex flex-col items-center">
        <div
          style={{
            color: gold.base,
            fontFamily: type_.serif,
            fontSize: 40,
            fontWeight: 600,
            letterSpacing: '-0.02em',
            lineHeight: 1,
          }}
        >
          COmodex
        </div>
        <div
          className="mt-2"
          style={{
            color: ink.faint,
            fontFamily: type_.mono,
            fontSize: 10,
            letterSpacing: '0.32em',
            textTransform: 'uppercase',
          }}
        >
          Raw Materials · Refined
        </div>
      </div>

      <motion.div
        {...cardEntrance}
        className={`w-full max-w-[380px] ${radius.card} p-6 shadow-[0_1px_0_0_rgba(255,255,255,0.02)_inset]`}
        style={{
          background: surface.raised,
          border: `1px solid ${surface.border}`,
        }}
      >
        <div
          className="mb-1"
          style={{
            color: ink.faint,
            fontFamily: type_.mono,
            fontSize: 11,
            letterSpacing: '0.22em',
            textTransform: 'uppercase',
          }}
        >
          Access
        </div>
        <div
          className="mb-1"
          style={{
            color: ink.hi,
            fontFamily: type_.serif,
            fontSize: 20,
          }}
        >
          Sign in to continue
        </div>
        <div
          className="mb-5"
          style={{ color: ink.faint, fontSize: 12, lineHeight: 1.35 }}
        >
          Magic link or password — your choice. Or take the guided demo below, no account needed.
        </div>

        {/* Tabs */}
        <div
          className="flex gap-1 p-1 rounded-md mb-5"
          style={{ background: surface.deep, border: `1px solid ${surface.borderHi}` }}
        >
          {TABS.map((t) => {
            const active = tab === t.id
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => switchTab(t.id)}
                className="flex-1 py-2 rounded transition-colors"
                style={{
                  fontFamily: type_.mono,
                  fontSize: 11,
                  letterSpacing: '0.16em',
                  textTransform: 'uppercase',
                  background: active ? surface.raisedHi : 'transparent',
                  color: active ? gold.base : ink.faint,
                }}
              >
                {t.label}
              </button>
            )
          })}
        </div>

        <AnimatePresence mode="wait">
          {tab === 'magic' && (
            <motion.div
              key="magic"
              {...tabMotion(1)}
            >
              {magicSentTo ? (
                <div
                  className="rounded-md p-4"
                  style={{
                    background: surface.raisedHi,
                    border: `1px solid ${gold.edge}`,
                  }}
                >
                  <div
                    className="mb-1.5"
                    style={{
                      color: gold.base,
                      fontFamily: type_.mono,
                      fontSize: 12,
                      letterSpacing: '0.04em',
                      textTransform: 'uppercase',
                    }}
                  >
                    Link dispatched
                  </div>
                  <div style={{ color: ink.hi, fontSize: 13, lineHeight: 1.35 }}>
                    Check your inbox — we sent a link to{' '}
                    <span style={{ color: gold.base, fontFamily: type_.mono }}>{magicSentTo}</span>.
                    Open it on this device to enter the terminal.
                  </div>
                  <button
                    type="button"
                    onClick={() => { setMagicSentTo(''); setEmail('') }}
                    className={`mt-3 ${linkCls}`}
                    style={{
                      fontFamily: type_.mono,
                      fontSize: 11,
                      letterSpacing: '0.04em',
                      textTransform: 'uppercase',
                    }}
                  >
                    ← Use a different email
                  </button>
                </div>
              ) : (
                <form onSubmit={onMagicSubmit} className="flex flex-col gap-3">
                  <div>
                    <FieldLabel>Email</FieldLabel>
                    <input
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="trader@example.com"
                      className={cls.input}
                      disabled={busy}
                    />
                  </div>
                  {err && <div style={{ color: st.loss, fontSize: 12 }}>{err}</div>}
                  <button
                    type="submit"
                    disabled={busy}
                    className={`w-full mt-1 ${cls.ctaPrimary}`}
                  >
                    {busy ? <><Spinner /> &nbsp;Sending</> : 'Send magic link'}
                  </button>
                  <div style={{ color: ink.faint, fontSize: 11, lineHeight: 1.35 }}>
                    A one-time link will arrive in your inbox. No password to remember.
                  </div>
                </form>
              )}
            </motion.div>
          )}

          {tab === 'password' && (
            <motion.div
              key="password"
              {...tabMotion(-1)}
            >
              {resetSentTo ? (
                <div
                  className="rounded-md p-4"
                  style={{
                    background: surface.raisedHi,
                    border: `1px solid ${gold.edge}`,
                  }}
                >
                  <div
                    className="mb-1.5"
                    style={{
                      color: gold.base,
                      fontFamily: type_.mono,
                      fontSize: 12,
                      letterSpacing: '0.04em',
                      textTransform: 'uppercase',
                    }}
                  >
                    Reset link dispatched
                  </div>
                  <div style={{ color: ink.hi, fontSize: 13, lineHeight: 1.35 }}>
                    Check your inbox — we sent a password reset link to{' '}
                    <span style={{ color: gold.base, fontFamily: type_.mono }}>{resetSentTo}</span>.
                    Follow it to set a new password, then sign in here.
                  </div>
                  <button
                    type="button"
                    onClick={() => setResetSentTo('')}
                    className={`mt-3 ${linkCls}`}
                    style={{
                      fontFamily: type_.mono,
                      fontSize: 11,
                      letterSpacing: '0.04em',
                      textTransform: 'uppercase',
                    }}
                  >
                    ← Back to sign in
                  </button>
                </div>
              ) : (
              <form onSubmit={onPasswordSubmit} className="flex flex-col gap-3">
                <div>
                  <FieldLabel>Email</FieldLabel>
                  <input
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="trader@example.com"
                    className={cls.input}
                    disabled={busy}
                  />
                </div>
                <div>
                  <FieldLabel>Password</FieldLabel>
                  <input
                    type="password"
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'signup' ? 'At least 8 characters' : '••••••••'}
                    className={cls.input}
                    disabled={busy}
                  />
                </div>
                {mode === 'signup' && (
                  <div>
                    <FieldLabel>Confirm password</FieldLabel>
                    <input
                      type="password"
                      autoComplete="new-password"
                      value={confirm}
                      onChange={(e) => setConfirm(e.target.value)}
                      placeholder="Re-enter password"
                      className={cls.input}
                      disabled={busy}
                    />
                  </div>
                )}
                {err && <div style={{ color: st.loss, fontSize: 12 }}>{err}</div>}
                <button
                  type="submit"
                  disabled={busy}
                  className={`w-full mt-1 ${cls.ctaPrimary}`}
                >
                  {busy
                    ? <><Spinner /> &nbsp;{mode === 'signup' ? 'Creating' : 'Signing in'}</>
                    : (mode === 'signup' ? 'Create account' : 'Sign in')}
                </button>
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => { setMode(mode === 'signup' ? 'signin' : 'signup'); setErr('') }}
                    className={`min-h-[44px] ${linkCls}`}
                    style={{
                      fontFamily: type_.mono,
                      fontSize: 11,
                      letterSpacing: '0.04em',
                      textTransform: 'uppercase',
                    }}
                    disabled={busy}
                  >
                    {mode === 'signup' ? '← Already have an account? Sign in' : 'Create account →'}
                  </button>
                  {mode === 'signin' && (
                    <button
                      type="button"
                      onClick={onForgotPassword}
                      className={`min-h-[44px] ${linkCls}`}
                      style={{
                        fontFamily: type_.mono,
                        fontSize: 11,
                        letterSpacing: '0.04em',
                        textTransform: 'uppercase',
                      }}
                      disabled={busy}
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
              </form>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      <button
        type="button"
        onClick={startGuidedDemo}
        className={`mt-6 ${linkCls}`}
        style={{
          fontFamily: type_.mono,
          fontSize: 11,
          letterSpacing: '0.08em',
        }}
      >
        Try the guided demo → no account needed
      </button>

      <div className="mt-6 flex flex-col items-center gap-1.5 text-center">
        <div
          style={{
            color: ink.ghost,
            fontFamily: type_.mono,
            fontSize: 10,
            letterSpacing: '0.22em',
            textTransform: 'uppercase',
          }}
        >
          One career. Real leagues. Your first trade in 90 seconds.
        </div>
      </div>
      </div>
    </div>
  )
}
