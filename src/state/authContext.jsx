// authContext.jsx
// React context for Supabase auth. Wraps the whole app in main.jsx.
//
// Exposes:
//   { session, user, loading,
//     signInWithMagicLink, signInWithPassword, signUpWithPassword,
//     resetPassword, signOut }
//
// Methods return { error } shape — null on success, an Error-like on failure.
// `loading` is true until the initial getSession() resolves; the app gate in
// App.jsx uses it to render a minimal shell instead of flashing the auth screen
// for users who already have a session.

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { supabase } from '../lib/supabase.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true
    let settled = false

    // A dead backend (e.g. deleted Supabase project → NXDOMAIN) makes
    // getSession() hang forever, pinning the app on the CONNECTING shell.
    // Race it against a 5s timeout and treat timeout as signed-out.
    const sessionTimeout = setTimeout(() => {
      if (!mounted || settled) return
      settled = true
      console.warn(
        '[auth] supabase.auth.getSession() did not resolve within 5s — ' +
        'backend unreachable or misconfigured. Treating as signed out.'
      )
      setSession(null)
      setLoading(false)
    }, 5000)

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted || settled) return
      settled = true
      clearTimeout(sessionTimeout)
      setSession(data?.session ?? null)
      setLoading(false)
    }).catch(() => {
      if (!mounted || settled) return
      settled = true
      clearTimeout(sessionTimeout)
      setSession(null)
      setLoading(false)
    })

    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return
      setSession(nextSession ?? null)
    })

    return () => {
      mounted = false
      clearTimeout(sessionTimeout)
      sub?.subscription?.unsubscribe?.()
    }
  }, [])

  const signInWithMagicLink = useCallback(async (email) => {
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: window.location.origin,
      },
    })
    return { error }
  }, [])

  const signInWithPassword = useCallback(async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    return { error }
  }, [])

  const signUpWithPassword = useCallback(async (email, password) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: window.location.origin,
      },
    })
    return { error }
  }, [])

  const resetPassword = useCallback(async (email) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin,
    })
    return { error }
  }, [])

  const signOut = useCallback(async () => {
    const { error } = await supabase.auth.signOut()
    return { error }
  }, [])

  const value = {
    session,
    user: session?.user ?? null,
    loading,
    signInWithMagicLink,
    signInWithPassword,
    signUpWithPassword,
    resetPassword,
    signOut,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
