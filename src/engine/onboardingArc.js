// onboardingArc.js — Meta F2: 7-day onboarding arc
// Reads daysPlayed (from dailyStreak.lastSeen counts) + provides the
// next-tooltip payload for OnboardingArc.jsx.

const KEY = 'commodex_onboarding_seen_v1'

const STEPS = [
  { day: 1, eyebrow: 'Day 1', title: 'The trade.',           body: 'Buy, sell, close. Everything else is bonus.' },
  { day: 2, eyebrow: 'Day 2', title: 'Your MD is watching.', body: 'Every close, your MD has an opinion. They\'re named, and they remember.' },
  { day: 3, eyebrow: 'Day 3', title: 'The morning brief.',   body: 'Start each session with the brief — it tells you what changed overnight.' },
  { day: 4, eyebrow: 'Day 4', title: 'The journal.',         body: 'Track what you traded and why. The mentor reads it later.' },
  { day: 5, eyebrow: 'Day 5', title: 'A second commodity.',  body: 'Spread your conviction. Two commodities means two stories.' },
  { day: 6, eyebrow: 'Day 6', title: 'The daily mission.',   body: 'Each day has one optional mission. Hit it for the streak bonus.' },
  { day: 7, eyebrow: 'Day 7', title: 'Graduation.',          body: 'You\'ve seen the loop. Pick your next mode: Leagues, Competitions, or stay in Career.' },
]

function readSeen() {
  try { return JSON.parse(localStorage.getItem(KEY) || '[]') } catch { return [] }
}
function writeSeen(list) {
  try { localStorage.setItem(KEY, JSON.stringify(list)) } catch {}
}

// Returns the next unseen onboarding step for the given day-of-play,
// or null if none. `dayOfPlay` is the cross-mode daily streak.current.
export function nextStep(dayOfPlay) {
  const seen = new Set(readSeen())
  const candidate = STEPS.find(s => s.day <= dayOfPlay && !seen.has(s.day))
  return candidate || null
}

export function markSeen(day) {
  const seen = readSeen()
  if (!seen.includes(day)) {
    seen.push(day)
    writeSeen(seen)
  }
}

export function allSteps() { return STEPS }
