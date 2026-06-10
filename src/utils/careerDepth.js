// Career depth preference: 'simple' (default — clean, easy) or 'deep'
// (every tool exposed). Persisted per-device. The desktop TopBar and mobile
// BottomNav both read it, and a CustomEvent keeps any mounted nav in sync.

import { useState, useEffect, useCallback } from 'react'

const KEY = 'comodex_career_depth'
const EVENT = 'career-depth-change'

export function readCareerDepth() {
  try {
    return localStorage.getItem(KEY) === 'deep' ? 'deep' : 'simple'
  } catch {
    return 'simple'
  }
}

export function useCareerDepth() {
  const [depth, setDepth] = useState(readCareerDepth)

  useEffect(() => {
    const onChange = (e) => setDepth(e.detail === 'deep' ? 'deep' : 'simple')
    window.addEventListener(EVENT, onChange)
    return () => window.removeEventListener(EVENT, onChange)
  }, [])

  const toggle = useCallback(() => {
    setDepth((prev) => {
      const next = prev === 'deep' ? 'simple' : 'deep'
      try { localStorage.setItem(KEY, next) } catch {}
      try { window.dispatchEvent(new CustomEvent(EVENT, { detail: next })) } catch {}
      return next
    })
  }, [])

  return [depth, toggle]
}
