// AuthScreen.jsx
// The unauthenticated wall. Magic link primary, password fallback.
// Sign-up is required from first launch — there is no anonymous play.
//
// Visual identity: dark bg (#0A0E1A), gold accents (#C8A84B), Playfair serif
// for display, Inter for body, JetBrains Mono for keys/labels.

import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuth } from '../../state/authContext.jsx'

const TABS = [
  { id: 'magic', label: 'Magic link' },
  { id: 'password', label: 'Password' },
]

function Spinner() {
  return (
    <span
      className="inline-block w-3.5 h-3.5 rounded-full border-2 border-[#C8A84B]/30 border-t-[#C8A84B] animate-spin align-[-2px]"
      aria-label="Working"
    />
  )
}

function FieldLabel({ children }) {
  return (
    <div className="text-[10px] tracking-[0.18em] uppercase text-[#8899AA] font-mono mb-1.5">
      {children}
    </div>
  )
}

const inputCls =
  'w-full bg-[#0D1220] border border-[#2D3748] rounded-md px-3 py-2.5 ' +
  'text-[14px] text-[#F7FAFC] placeholder-[#4A5568] outline-none transition-colors ' +
  'focus:border-[#C8A84B]/60 focus:bg-[#10162A]'

const primaryBtnCls =
  'w-full mt-1 px-4 py-2.5 rounded-md bg-[#C8A84B] text-[#0A0E1A] ' +
  'text-[13px] font-medium tracking-wide uppercase font-mono ' +
  'hover:bg-[#D4B65C] disabled:bg-[#C8A84B]/40 disabled:cursor-not-allowed transition-colors'

export default function AuthScreen() {
  const { signInWithMagicLink, signInWithPassword, signUpWithPassword } = useAuth()
  const [tab, setTab] = useState('magic')
  const [mode, setMode] = useState('signin') // 'signin' | 'signup' (password tab only)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [magicSentTo, setMagicSentTo] = useState('')

  const switchTab = (id) => {
    if (busy) return
    setTab(id)
    setErr('')
    setMagicSentTo('')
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
    // On success the auth listener flips the gate; nothing else to do here.
  }

  return (
    <div className="min-h-screen bg-[#0A0E1A] text-[#F7FAFC] flex flex-col items-center justify-center px-5 py-10">
      {/* Wordmark */}
      <div className="mb-10 flex flex-col items-center">
        <div
          className="text-[40px] font-semibold text-[#C8A84B] tracking-tight leading-none"
          style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
        >
          COmodex
        </div>
        <div className="mt-2 text-[10px] tracking-[0.32em] uppercase text-[#8899AA] font-mono">
          Commodity Trading Terminal
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="w-full max-w-[380px] rounded-xl border border-[#2D3748] bg-[#0D1220] shadow-card p-6"
      >
        <div className="mb-1 text-[11px] tracking-[0.22em] uppercase text-[#8899AA] font-mono">
          Access
        </div>
        <div
          className="text-[20px] mb-1"
          style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
        >
          Sign in to continue
        </div>
        <div className="text-[12px] text-[#8899AA] mb-5 leading-snug">
          Magic link or password — your choice. The terminal does not run for guests.
        </div>

        {/* Tabs */}
        <div className="flex gap-1 p-1 rounded-md bg-[#0A0E1A] border border-[#2D3748] mb-5">
          {TABS.map((t) => {
            const active = tab === t.id
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => switchTab(t.id)}
                className={
                  'flex-1 text-[11px] tracking-[0.16em] uppercase font-mono py-2 rounded transition-colors ' +
                  (active
                    ? 'bg-[#1C2333] text-[#C8A84B]'
                    : 'text-[#8899AA] hover:text-[#F7FAFC]')
                }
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
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 8 }}
              transition={{ duration: 0.18 }}
            >
              {magicSentTo ? (
                <div className="rounded-md border border-[#C8A84B]/30 bg-[#10162A] p-4">
                  <div className="text-[12px] text-[#C8A84B] tracking-wide uppercase font-mono mb-1.5">
                    Link dispatched
                  </div>
                  <div className="text-[13px] text-[#F7FAFC] leading-snug">
                    Check your inbox — we sent a link to{' '}
                    <span className="font-mono text-[#C8A84B]">{magicSentTo}</span>.
                    Open it on this device to enter the terminal.
                  </div>
                  <button
                    type="button"
                    onClick={() => { setMagicSentTo(''); setEmail('') }}
                    className="mt-3 text-[11px] tracking-wide uppercase font-mono text-[#8899AA] hover:text-[#C8A84B]"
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
                      className={inputCls}
                      disabled={busy}
                    />
                  </div>
                  {err && <div className="text-[12px] text-[#FC8181]">{err}</div>}
                  <button type="submit" disabled={busy} className={primaryBtnCls}>
                    {busy ? <><Spinner /> &nbsp;Sending</> : 'Send magic link'}
                  </button>
                  <div className="text-[11px] text-[#8899AA] leading-snug">
                    A one-time link will arrive in your inbox. No password to remember.
                  </div>
                </form>
              )}
            </motion.div>
          )}

          {tab === 'password' && (
            <motion.div
              key="password"
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              transition={{ duration: 0.18 }}
            >
              <form onSubmit={onPasswordSubmit} className="flex flex-col gap-3">
                <div>
                  <FieldLabel>Email</FieldLabel>
                  <input
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="trader@example.com"
                    className={inputCls}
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
                    className={inputCls}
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
                      className={inputCls}
                      disabled={busy}
                    />
                  </div>
                )}
                {err && <div className="text-[12px] text-[#FC8181]">{err}</div>}
                <button type="submit" disabled={busy} className={primaryBtnCls}>
                  {busy
                    ? <><Spinner /> &nbsp;{mode === 'signup' ? 'Creating' : 'Signing in'}</>
                    : (mode === 'signup' ? 'Create account' : 'Sign in')}
                </button>
                <button
                  type="button"
                  onClick={() => { setMode(mode === 'signup' ? 'signin' : 'signup'); setErr('') }}
                  className="text-[11px] tracking-wide uppercase font-mono text-[#8899AA] hover:text-[#C8A84B] self-start"
                  disabled={busy}
                >
                  {mode === 'signup' ? '← Already have an account? Sign in' : 'Create account →'}
                </button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      <div className="mt-8 text-[10px] tracking-[0.22em] uppercase text-[#4A5568] font-mono">
        Single-player. No public leaderboard. Saves stay on this device.
      </div>
    </div>
  )
}
