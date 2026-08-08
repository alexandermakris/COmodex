import React, { useEffect, useState } from 'react'
import { motion } from 'framer-motion'

export default function EventCard({ event, onReact }) {
  const isExtreme = event.category === 'extreme'
  const reactionSeconds = isExtreme ? 90 : 45
  const [remaining, setRemaining] = useState(reactionSeconds)
  const [whyOpen, setWhyOpen] = useState(false)

  useEffect(() => {
    const id = setInterval(() => setRemaining(r => Math.max(0, r - 1)), 1000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    if (remaining === 0) onReact()
  }, [remaining])

  const arc = (1 - remaining / reactionSeconds) * 360

  return (
    <motion.div initial={{opacity:0, scale:0.96}} animate={{opacity:1, scale:1}}
      className={`card p-6 ${isExtreme ? 'border-loss shadow-loss animate-pulseGold' : ''}`}>
      <div className="flex items-center gap-3">
        <div className="relative w-14 h-14">
          <svg viewBox="0 0 36 36" className="w-14 h-14 -rotate-90">
            <circle cx="18" cy="18" r="14" fill="none" stroke="#282D33" strokeWidth="3" />
            <circle cx="18" cy="18" r="14" fill="none" stroke={isExtreme ? '#FC8181' : '#EEB765'} strokeWidth="3"
              strokeDasharray={`${(arc / 360) * 88} 88`} strokeLinecap="round" />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center mono text-data">{remaining}</div>
        </div>
        <div className="flex-1">
          <div className="text-text-secondary text-micro uppercase tracking-wider">{isExtreme ? '⚠ Emergency Bulletin' : 'Market Event'}</div>
          <div className="text-h font-semibold">{event.title}</div>
        </div>
      </div>
      <div className="mt-4 text-body">{event.headline ? (typeof event.headline === 'function' ? event.headline({}) : event.headline) : event.title}</div>
      {event.hint && (
        <div className="mt-2 text-data text-text-secondary italic">Hint: {typeof event.hint === 'function' ? event.hint({ variables: {} }) : event.hint}</div>
      )}
      {event.why && (
        <div className="mt-3">
          <button
            onClick={() => setWhyOpen(o => !o)}
            className="text-data text-text-secondary hover:text-[#EEB765] transition-colors flex items-center gap-1"
          >
            <span>📚 Why this matters</span>
            <span>{whyOpen ? '▴' : '▾'}</span>
          </button>
          {whyOpen && (
            <div className="mt-2 bg-bg-secondary border-l-2 border-[#EEB765] p-3 italic text-data text-text-secondary">
              {event.why}
            </div>
          )}
        </div>
      )}
      <div className="flex gap-2 justify-end mt-6">
        <button onClick={onReact} className="btn">Acknowledge</button>
        <button onClick={onReact} className={`btn-primary ${isExtreme ? 'animate-heartbeat' : ''}`}>React Now</button>
      </div>
    </motion.div>
  )
}
