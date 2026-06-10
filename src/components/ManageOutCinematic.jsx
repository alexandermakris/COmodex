// ManageOutCinematic.jsx — Career v2 Batch C: the soft-but-honest
// "you're being managed out" full-screen moment.
//
// Severity tiers: 'talked' / 'pip' / 'fired'. Each gets a different
// MD voice + different player choices. Dispatches DISMISS_MANAGE_OUT
// when the player acknowledges.

import React, { useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { sfx } from '../utils/sound.js'

const COPY = {
  talked: {
    eyebrow: '⚠️ A quiet word',
    title: "Let's grab a coffee.",
    body: "The MD pulls you aside in the hallway. 'Look — I don't want to make this a thing. Your numbers haven't been bad, exactly. But you've been bottom of the rail for a couple of quarters now. Just want you to know I'm watching. What's the read?'",
    options: [
      { id: 'commit', label: 'Tell them you\'ve got it.', note: 'No commitment made.' },
      { id: 'reset',  label: 'Ask for a 1-on-1 to reset.', note: 'A coaching session is on the calendar.' },
    ],
    accent: '#F6AD55',
  },
  pip: {
    eyebrow: '⚠️ Performance Improvement Plan',
    title: 'The PIP is on the table.',
    body: "Compliance walks you to the MD's office. 'We're putting you on a 90-day PIP. Specific numbers, weekly check-ins. This isn't a punishment — it's a paper trail. If things turn around, the PIP disappears. If not, we'll have a different conversation.'",
    options: [
      { id: 'accept', label: 'Sign the PIP. Get back to work.', note: 'Two months of weekly reviews ahead.' },
      { id: 'negotiate', label: 'Push back on the timeline.', note: 'You bought a quarter. Use it.' },
    ],
    accent: '#FC8181',
  },
  fired: {
    eyebrow: '💔 The exit',
    title: "It's over here.",
    body: "The MD's voice is gentle but the meeting is short. 'I'm sorry. The desk needs to see results we haven't seen. You're a smart trader — this just wasn't the right firm. HR will handle the paperwork. Take the week. Then go find a place that's a better fit.'\n\nYou pack up your screens and the bottle of single malt from the bottom drawer. The desk waves as you walk out. A smaller firm down the road will take you on at one rank lower.",
    options: [
      { id: 'restart', label: 'Take the job at the smaller firm.', note: 'Start over, one rank down. The story isn\'t finished.' },
    ],
    accent: '#FC8181',
  },
}

export default function ManageOutCinematic() {
  const { state, dispatch } = useStore()
  const payload = state.pendingManageOut
  useEffect(() => { if (payload) sfx.error() }, [!!payload])
  if (!payload) return null

  const copy = COPY[payload.severity] || COPY.talked

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 z-[90] flex items-center justify-center p-4"
        style={{ background: 'rgba(5,8,16,0.92)' }}
      >
        <motion.div
          initial={{ opacity: 0, y: 16, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="rounded-3xl w-full max-w-xl overflow-hidden"
          style={{
            background: `linear-gradient(165deg, ${copy.accent}22 0%, #0D1220 60%, #050810 100%)`,
            border: `1px solid ${copy.accent}88`,
            boxShadow: '0 24px 60px -16px rgba(0,0,0,0.6)',
          }}
        >
          <div className="px-7 py-7">
            <div className="mb-2" style={{ color: copy.accent, fontSize: 10, letterSpacing: '0.32em', textTransform: 'uppercase', fontFamily: 'JetBrains Mono, monospace' }}>
              {copy.eyebrow}
            </div>
            <h2 style={{ color: '#F7FAFC', fontFamily: 'Playfair Display, serif', fontSize: 'clamp(1.7rem, 4vw, 2.2rem)', fontWeight: 500, lineHeight: 1.1, marginBottom: 16 }}>
              {copy.title}
            </h2>
            <p style={{ color: '#CBD5E0', fontFamily: 'Playfair Display, serif', fontSize: 15, lineHeight: 1.55, marginBottom: 22, whiteSpace: 'pre-line' }}>
              {copy.body}
            </p>
            <div className="flex flex-col gap-2">
              {copy.options.map(opt => (
                <button
                  key={opt.id}
                  onClick={() => { dispatch({ type: 'DISMISS_MANAGE_OUT', choice: opt.id }); sfx.modalSpring() }}
                  className="text-left px-4 py-3 rounded-xl transition-colors"
                  style={{ background: 'rgba(13,18,32,0.6)', border: '1px solid rgba(45,55,72,0.6)' }}
                  onMouseEnter={e => (e.currentTarget.style.borderColor = copy.accent)}
                  onMouseLeave={e => (e.currentTarget.style.borderColor = 'rgba(45,55,72,0.6)')}
                >
                  <div style={{ color: '#F7FAFC', fontFamily: 'Playfair Display, serif', fontSize: 15, fontWeight: 500 }}>
                    {opt.label}
                  </div>
                  <div className="text-[12px] italic mt-0.5" style={{ color: '#A0AEC0' }}>{opt.note}</div>
                </button>
              ))}
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
