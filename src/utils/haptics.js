// haptics.js — Meta F18: Micro-interaction layer (haptics)
//
// Web Vibration API wrappers. Quiet by default. On desktop the
// vibrate calls are no-ops.

const KEY = 'commodex_haptics_v1'

function enabled() {
  try {
    const raw = localStorage.getItem(KEY)
    return raw === null ? true : raw === '1'
  } catch { return true }
}

function fire(pattern) {
  if (!enabled()) return
  if (typeof navigator === 'undefined' || !navigator.vibrate) return
  try { navigator.vibrate(pattern) } catch {}
}

// Public taps — short, distinct patterns.
export const haptics = {
  tap()       { fire(8) },
  pop()       { fire(14) },
  success()   { fire([18, 30, 24]) },
  fail()      { fire([40, 28, 40]) },
  notify()    { fire([12, 18, 12]) },
}
