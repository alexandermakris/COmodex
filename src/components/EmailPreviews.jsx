// EmailPreviews.jsx — Meta F9 (Morning Brief) + F10 (Re-engagement)
//
// Email delivery requires a backend (Resend / Postmark / similar) +
// VAPID/SMTP config. For v1 the surface is in-app preview: the player
// sees what the email would say + opts in. When the backend lands
// the same templates render server-side.

import React, { useState } from 'react'
import { motion } from 'framer-motion'
import {
  gold, surface, text as ink, type as type_, cls,
} from '../styles/tokens.js'
import { getStreak } from '../utils/dailyStreak.js'

const OPT_KEY = 'commodex_email_optin_v1'

function readOpt() {
  try { return JSON.parse(localStorage.getItem(OPT_KEY) || '{"morning":false,"reengagement":true}') }
  catch { return { morning: false, reengagement: true } }
}
function writeOpt(v) {
  try { localStorage.setItem(OPT_KEY, JSON.stringify(v)) } catch {}
}

function MorningBriefPreview({ name }) {
  return (
    <div className="rounded-2xl px-5 py-4 text-[13px]" style={{ background: surface.deep, border: `1px solid ${surface.border}`, color: ink.body }}>
      <div className="text-[10px] mb-2" style={{ color: gold.warm, fontFamily: type_.mono, letterSpacing: '0.22em', textTransform: 'uppercase' }}>
        From: COmodex · 8:30 GMT
      </div>
      <div style={{ color: ink.hi, fontFamily: type_.serif, fontSize: 17, marginBottom: 8 }}>
        Good morning, {name || 'Trader'}.
      </div>
      <p className="mb-2">Today's catalyst: OPEC+ statement at 14:00. Energy desks already pre-positioned long.</p>
      <p className="mb-2">Top from yesterday's CommodTimes: <em style={{ color: ink.hi }}>"Copper screens flash green as LME stocks crater."</em></p>
      <p>What to watch: gold tape into the Fed minutes after close. The whole macro complex hinges on the dot-plot revision.</p>
    </div>
  )
}

const REENG = [
  { day: 7,  subject: 'We miss you — here\'s what you missed', body: 'Your maths-department league moved while you were away. Kayla is now leading by 4.2%. The Friday digest dropped on Friday; opens with a paragraph about Marcus\'s copper short.' },
  { day: 14, subject: 'Your league rival just won the season', body: 'The Maths Department league ended last night. Kayla took the trophy. The cinematic + bracket are saved on your Hall of Fame page — open the app to read the writeup.' },
  { day: 30, subject: 'One final note — your slot is held', body: 'Your Career save is intact. Your trader DNA hasn\'t expired. Your seat at the desk is waiting. No pressure — but the door doesn\'t close.' },
]

export default function EmailPreviews({ profile, onExit }) {
  const [opt, setOpt] = useState(() => readOpt())
  const streak = getStreak()
  function set(key, value) { const next = { ...opt, [key]: value }; setOpt(next); writeOpt(next) }

  return (
    <div className={cls.page}>
      <div className="max-w-3xl mx-auto px-5 sm:px-8 py-10">
        <div className="flex items-center justify-between mb-8">
          <button onClick={onExit} className="text-[14px]" style={{ color: ink.muted }}>← Back</button>
          <div className={cls.ceremonialLabel}>COmodex · Mail</div>
        </div>

        <motion.header initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <div style={{ color: gold.warm, fontSize: 11, letterSpacing: '0.32em', textTransform: 'uppercase', fontFamily: type_.mono }}>
            ✉️ Mail preferences
          </div>
          <h1 style={{ color: gold.base, fontFamily: type_.serif, fontSize: 'clamp(2rem, 5vw, 2.6rem)', fontWeight: 500, lineHeight: 1.1 }}>
            Free inbox real estate.
          </h1>
          <p className="mt-3 max-w-xl" style={{ color: ink.body, fontSize: 14, lineHeight: 1.5 }}>
            Two email surfaces. Both opt-in. Templates here. Real delivery lands with the backend mail pass (Resend/Postmark).
          </p>
        </motion.header>

        <section className="mb-10">
          <div className="flex items-center justify-between mb-3">
            <div style={{ color: gold.warm, fontSize: 11, letterSpacing: '0.22em', textTransform: 'uppercase', fontFamily: type_.mono, fontWeight: 700 }}>
              F9 · Morning brief
            </div>
            <button onClick={() => set('morning', !opt.morning)} className="px-3 py-1 rounded-full text-[11px]" style={{ background: opt.morning ? gold.faint : surface.deep, color: opt.morning ? gold.warm : ink.body, border: `1px solid ${opt.morning ? gold.edge : surface.borderHi}`, fontFamily: type_.mono }}>
              {opt.morning ? '✓ ON' : 'Off'}
            </button>
          </div>
          <MorningBriefPreview name={profile?.name} />
        </section>

        <section>
          <div className="flex items-center justify-between mb-3">
            <div style={{ color: gold.warm, fontSize: 11, letterSpacing: '0.22em', textTransform: 'uppercase', fontFamily: type_.mono, fontWeight: 700 }}>
              F10 · Re-engagement (3 touches)
            </div>
            <button onClick={() => set('reengagement', !opt.reengagement)} className="px-3 py-1 rounded-full text-[11px]" style={{ background: opt.reengagement ? gold.faint : surface.deep, color: opt.reengagement ? gold.warm : ink.body, border: `1px solid ${opt.reengagement ? gold.edge : surface.borderHi}`, fontFamily: type_.mono }}>
              {opt.reengagement ? '✓ ON' : 'Off'}
            </button>
          </div>
          <div className="flex flex-col gap-3">
            {REENG.map(r => (
              <div key={r.day} className="rounded-2xl px-5 py-4 text-[13px]" style={{ background: surface.deep, border: `1px solid ${surface.border}` }}>
                <div className="text-[10px] mb-2" style={{ color: gold.warm, fontFamily: type_.mono, letterSpacing: '0.22em', textTransform: 'uppercase' }}>
                  Day {r.day}
                </div>
                <div style={{ color: ink.hi, fontFamily: type_.serif, fontSize: 15, marginBottom: 6 }}>{r.subject}</div>
                <div style={{ color: ink.body }}>{r.body}</div>
              </div>
            ))}
          </div>
        </section>

        <div className="text-center mt-8 text-[11px] italic" style={{ color: ink.ghost, fontFamily: type_.serif }}>
          v1: opt-in stored locally. Server-side delivery lands when the mail backend ships.
        </div>
      </div>
    </div>
  )
}
