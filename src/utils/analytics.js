// analytics.js — Meta F20: Analytics + error reporting (v1: local-only)
//
// Captures every event into a circular localStorage buffer so the
// operator can read it back on-device. v2 ships the buffer to a
// real analytics sink (PostHog / Mixpanel / Plausible) — at that
// point only the `flush()` implementation changes.

const EVENTS_KEY = 'commodex_analytics_events_v1'
const ERRORS_KEY = 'commodex_analytics_errors_v1'
const MAX = 500

function read(key) {
  try { return JSON.parse(localStorage.getItem(key) || '[]') } catch { return [] }
}
function write(key, list) {
  try { localStorage.setItem(key, JSON.stringify(list.slice(-MAX))) } catch {}
}

function nowIso() { try { return new Date().toISOString() } catch { return '' } }

export function track(event, props = {}) {
  const list = read(EVENTS_KEY)
  list.push({ event, props, at: Date.now(), iso: nowIso() })
  write(EVENTS_KEY, list)
}

export function trackError(err, context = {}) {
  const list = read(ERRORS_KEY)
  list.push({
    message: err?.message || String(err || 'unknown'),
    stack: err?.stack ? String(err.stack).slice(0, 800) : null,
    context,
    at: Date.now(),
    iso: nowIso(),
  })
  write(ERRORS_KEY, list)
}

export function readEvents() { return read(EVENTS_KEY) }
export function readErrors() { return read(ERRORS_KEY) }

export function clearAll() {
  try {
    localStorage.removeItem(EVENTS_KEY)
    localStorage.removeItem(ERRORS_KEY)
  } catch {}
}

// Global window.onerror + unhandledrejection wiring. Call once on app boot.
let installed = false
export function installErrorReporter() {
  if (installed || typeof window === 'undefined') return
  installed = true
  window.addEventListener('error', e => trackError(e.error || e.message, { type: 'window.error', filename: e.filename }))
  window.addEventListener('unhandledrejection', e => trackError(e.reason, { type: 'unhandledrejection' }))
}
