// MainMenu.jsx — the Game Hub, pixel-exact to
// design/references/04_Game_Hub_menu.webp (1672×941).
//
// ARCHITECTURE: the reference IS the screen. The background is the design
// source itself with only the LIVE regions lifted out — the monogram
// initials and the status line ("● Market open · Geneva · 10:24 CET",
// which carries the real Geneva clock and market state). Everything else
// — wordmark, GAME HUB kicker, the stone corridor, the three mode
// columns with their Enter buttons, the footer line — is the design's own
// pixels, with invisible hit areas over the baked controls.
//
// FIXED SCREEN: one full-bleed 1672×941 canvas scaled to the viewport
// width and vertically centred — nothing scrolls, so the composition
// survives any window and scales cleanly down to a phone.
//
// Career Mode is now the only mode — Leagues and Competitions were cut
// along with their code. Everything else (continue career, mail, profile,
// records, society, hall of fame, wrapped, recap, tour, settings, sign
// out) lives behind the hamburger in an account drawer styled in the
// same register.

import React, { useEffect, useMemo, useState } from 'react'
import useFillScale from './shared/useFillScale.js'
import { useAuth } from '../state/authContext.jsx'
import { listSlots } from '../state/store.jsx'
import { sfx } from '../utils/sound.js'

const REF_W = 1672
const REF_H = 941
const SERIF = "'Playfair Display', Georgia, serif"
const SANS = "'Inter', -apple-system, sans-serif"

// ─── Measured geometry (reference px) ───────────────────────────────────────
const M = {
  ring: { c: [1522.5, 70.5], r: 25 },
  burger: [1572, 48, 1630, 96],
  status: { x: 54, cy: 218.5, dot: 9, fs: 13 },
  // Career Mode is the only mode. Leagues and Competitions were removed with
  // their code, so the baked art's three-column band is masked out below and
  // a single centred door is drawn live over it.
  doorBand: [0, 596, 1672, 905],
  career: [span => [836 - span / 2, 640, 836 + span / 2, 834]],
}

const INK = {
  page: '#080706',
  initials: '#E6E4E0',
  status: '#B4B3B0',
  statusDim: '#7A7671',
  dotOpen: '#DDC09C',          // the design's warm gold marker
  dotClosed: '#6E6B66',
  drawerBg: '#0C0B0A',
  drawerBorder: '#3A3226',
  drawerInk: '#B4B4B2',
  drawerGold: '#D9B87C',
  rule: 'rgba(255,255,255,0.08)',
}

// The real Geneva clock, and whether the (in-world) market is open —
// weekdays 08:00–18:30 Geneva time. Refreshes every half minute.
function useGenevaClock() {
  const read = () => {
    const now = new Date()
    const time = now.toLocaleTimeString('en-GB', {
      timeZone: 'Europe/Zurich', hour: '2-digit', minute: '2-digit', hour12: false,
    })
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Zurich', weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false,
    }).formatToParts(now)
    const get = (t) => parts.find(p => p.type === t)?.value
    const weekday = get('weekday')
    const minutes = Number(get('hour')) * 60 + Number(get('minute'))
    const open = !['Sat', 'Sun'].includes(weekday) && minutes >= 8 * 60 && minutes <= 18 * 60 + 30
    return { time, open }
  }
  const [clock, setClock] = useState(read)
  useEffect(() => {
    const t = setInterval(() => setClock(read()), 30_000)
    return () => clearInterval(t)
  }, [])
  return clock
}

function Hit({ rect, title, onClick }) {
  return (
    <button onClick={() => { sfx.click(); onClick && onClick() }} title={title} aria-label={title}
      className="absolute"
      style={{ left: rect[0], top: rect[1], width: rect[2] - rect[0], height: rect[3] - rect[1],
        background: 'transparent', cursor: 'pointer' }} />
  )
}

// ─── The account drawer behind the hamburger ────────────────────────────────
function AccountDrawer({ entries, onClose }) {
  return (
    <>
      <div className="absolute inset-0" style={{ background: 'rgba(4,4,3,0.55)', zIndex: 40 }} onClick={onClose} />
      <div className="absolute" style={{ right: 0, top: 0, bottom: 0, width: 380, zIndex: 41,
        background: INK.drawerBg, borderLeft: `1px solid ${INK.drawerBorder}`,
        boxShadow: '-40px 0 90px rgba(0,0,0,0.55)', overflowY: 'auto' }}>
        <div className="flex items-center justify-between" style={{ padding: '26px 30px 18px' }}>
          <span style={{ fontFamily: SANS, fontSize: 12, fontWeight: 600, letterSpacing: '0.2em', color: '#BE9A64' }}>
            MENU
          </span>
          <button onClick={() => { sfx.click(); onClose() }} aria-label="Close menu"
            style={{ background: 'transparent', border: 'none', color: '#8E8B86', fontSize: 20, cursor: 'pointer', lineHeight: 1 }}>
            ×
          </button>
        </div>
        {entries.map((e, i) => e === null ? (
          <div key={`rule-${i}`} style={{ height: 1, background: INK.rule, margin: '10px 30px' }} />
        ) : (
          <button key={e.label} onClick={() => { sfx.click(); onClose(); e.onClick() }}
            className="w-full text-left"
            style={{ padding: '13px 30px', background: 'transparent', border: 'none', cursor: 'pointer',
              fontFamily: SANS, fontSize: 12.5, fontWeight: 500, letterSpacing: '0.14em',
              textTransform: 'uppercase', color: e.gold ? INK.drawerGold : INK.drawerInk }}
            onMouseEnter={ev => (ev.currentTarget.style.background = 'rgba(176,140,80,0.07)')}
            onMouseLeave={ev => (ev.currentTarget.style.background = 'transparent')}>
            {e.label}
          </button>
        ))}
      </div>
    </>
  )
}

export default function MainMenu({
  profile,
  onEditProfile,
  onCareerHub,
  onContinueCareer,
  onSettings,
}) {
  const { user, signOut } = useAuth()
  const [fitRef, scale] = useFillScale()
  const [menuOpen, setMenuOpen] = useState(false)
  const { time, open } = useGenevaClock()

  const initials = ((profile?.name || user?.email || 'T')
    .split(/[ @]/).filter(Boolean).map(w => w[0]).join('').slice(0, 2) || 'T').toUpperCase()

  // most recent save → the drawer's fast path back to the desk
  const recentSlot = useMemo(() => {
    const slots = listSlots().filter(Boolean)
    if (!slots.length) return null
    return slots.reduce((a, b) => ((b.lastPlayed || 0) > (a.lastPlayed || 0) ? b : a)).slot
  }, [])

  const drawerEntries = [
    ...(recentSlot != null && onContinueCareer
      ? [{ label: 'Continue career', gold: true, onClick: () => onContinueCareer(recentSlot) }, null]
      : []),
    ...(onEditProfile ? [{ label: 'Edit profile', onClick: onEditProfile }] : []),
    ...(onSettings ? [{ label: 'Settings', onClick: onSettings }] : []),
    ...(signOut ? [{ label: 'Sign out', onClick: signOut }] : []),
  ]

  return (
    <div ref={fitRef} className="h-screen w-full overflow-hidden flex flex-col justify-center"
      style={{ background: INK.page }}>
      <div style={{ height: REF_H * scale, width: REF_W * scale, margin: '0 auto' }}>
        <div className="relative" style={{ width: REF_W, height: REF_H, transform: `scale(${scale})`, transformOrigin: 'top left' }}>

          {/* The design itself, live regions inpainted */}
          <img src="/home/menu.jpg" alt="" draggable="false"
            className="absolute select-none pointer-events-none"
            style={{ left: 0, top: 0, width: REF_W, height: REF_H }} />

          {/* ── live status line: real Geneva clock, real market state ── */}
          <span className="absolute flex items-center pointer-events-none"
            style={{ left: M.status.x, top: M.status.cy - 10, height: 20, gap: 11 }}>
            <span style={{ width: M.status.dot, height: M.status.dot, borderRadius: '50%',
              background: open ? INK.dotOpen : INK.dotClosed,
              boxShadow: open ? `0 0 8px rgba(221,192,156,0.45)` : 'none' }} />
            <span style={{ fontFamily: SANS, fontSize: M.status.fs, color: INK.status, letterSpacing: '0.02em', lineHeight: 1 }}>
              {open ? 'Market open' : 'Market closed'}
            </span>
            <span style={{ color: INK.statusDim, fontSize: 12, lineHeight: 1 }}>·</span>
            <span style={{ fontFamily: SANS, fontSize: M.status.fs, color: INK.status, letterSpacing: '0.02em', lineHeight: 1 }}>
              Geneva
            </span>
            <span style={{ color: INK.statusDim, fontSize: 12, lineHeight: 1 }}>·</span>
            <span style={{ fontFamily: SANS, fontSize: M.status.fs, color: INK.status, letterSpacing: '0.03em', lineHeight: 1 }}>
              {time} CET
            </span>
          </span>

          {/* ── live monogram in the baked ring ── */}
          <span className="absolute flex items-center justify-center pointer-events-none"
            style={{ left: M.ring.c[0] - M.ring.r, top: M.ring.c[1] - M.ring.r,
              width: M.ring.r * 2, height: M.ring.r * 2,
              fontFamily: SERIF, fontSize: 17, fontWeight: 500, letterSpacing: '0.04em', color: INK.initials }}>
            {initials}
          </span>

          {/* ── the baked art still paints three mode columns; Leagues and
                 Competitions no longer exist, so cover that band with the
                 floor's own gradient (sampled from the image) and draw the
                 one remaining door centred over it. ── */}
          <div className="absolute pointer-events-none"
            style={{ left: 0, top: M.doorBand[1], width: REF_W, height: M.doorBand[3] - M.doorBand[1],
              // Fades in from transparent so there is no seam where the mask
              // meets the floor, then tracks the floor's own darkening.
              background: 'linear-gradient(180deg,rgba(28,24,19,0) 0%,rgba(26,22,17,0.75) 9%,'
                + '#1A1712 15%,#171511 30%,#131311 55%,#0F0F0D 80%,#0B0B0A 100%)' }} />

          <button onClick={() => { sfx.click(); onCareerHub && onCareerHub() }}
            className="absolute flex flex-col items-center" title="Enter Career Mode"
            style={{ left: 0, right: 0, top: 652, width: REF_W, background: 'transparent',
              border: 'none', cursor: 'pointer' }}>
            <span style={{ fontFamily: SERIF, fontSize: 34, letterSpacing: '0.06em', color: '#E8E5DF' }}>
              CAREER MODE
            </span>
            <span style={{ fontFamily: SANS, fontSize: 15, color: '#9C9891', marginTop: 12 }}>
              Your trading career
            </span>
            <span className="flex items-center justify-center"
              style={{ marginTop: 22, width: 198, height: 50, gap: 14,
                border: '1px solid rgba(214,205,190,0.45)', fontFamily: SANS, fontSize: 15,
                color: '#E2DED7' }}>
              Enter
              <svg width="26" height="10" viewBox="0 0 26 10" fill="none" aria-hidden="true">
                <path d="M0 5h24M19.5 1l4.5 4-4.5 4" stroke="#E2DED7" strokeWidth="1.1" />
              </svg>
            </span>
          </button>

          {/* ── hits over the baked controls ── */}
          <Hit rect={[M.ring.c[0] - 29, M.ring.c[1] - 29, M.ring.c[0] + 29, M.ring.c[1] + 29]}
            title="Your profile" onClick={onEditProfile} />
          <Hit rect={M.burger} title="Menu" onClick={() => setMenuOpen(true)} />

          {menuOpen && <AccountDrawer entries={drawerEntries} onClose={() => setMenuOpen(false)} />}
        </div>
      </div>
    </div>
  )
}
