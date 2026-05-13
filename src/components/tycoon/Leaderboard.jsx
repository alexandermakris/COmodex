// Leaderboard — full-screen overlay showing the player and rival firms ranked
// by AUM. The player's row is highlighted in gold. Updates every second so
// rival AUM ticks visibly while the leaderboard is open.

import React, { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { getLeaderboard, fmtCash } from '../../engine/firmEngine.js'

export default function Leaderboard({ state, onClose }) {
  const [, setTick] = useState(0)
  // Re-render once a second so rival AUM looks alive
  useEffect(() => {
    const id = setInterval(() => setTick(t => (t + 1) & 0xffff), 1000)
    return () => clearInterval(id)
  }, [])

  const rows = getLeaderboard(state)
  const playerRow = rows.find(r => r.isPlayer)

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-[#0A0E1A]/95 backdrop-blur-md overflow-y-auto"
    >
      <div className="max-w-2xl mx-auto px-4 py-6 pb-24">
        <div className="flex items-center justify-between mb-5">
          <div>
            <div className="text-[10px] tracking-[0.4em] text-[#C8A84B]/70 uppercase">
              Leaderboard
            </div>
            <h2
              className="text-2xl"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              The street, ranked
            </h2>
          </div>
          <button
            onClick={onClose}
            className="text-[#A0AEC0] hover:text-[#F7FAFC] text-sm"
          >
            Close ✕
          </button>
        </div>

        {/* Player snapshot */}
        {playerRow && (
          <div
            className="bg-gradient-to-b from-[#14110a] via-[#0D1220] to-[#0A0E1A] border border-[#C8A84B]/40 rounded-2xl p-4 mb-5 text-center"
            style={{ boxShadow: '0 30px 80px rgba(0,0,0,0.5), inset 0 1px 0 rgba(200,168,75,0.15)' }}
          >
            <div className="text-[10px] text-[#C8A84B]/70 tracking-[0.4em] uppercase mb-1">
              Your position
            </div>
            <div
              className="font-serif text-4xl text-[#C8A84B]"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              #{playerRow.position}
            </div>
            <div className="text-[11px] text-[#A0AEC0] mt-1">
              of {rows.length} firms
            </div>
          </div>
        )}

        {/* Sorted rows */}
        <div className="space-y-2">
          <AnimatePresence>
            {rows.map(r => (
              <motion.div
                layout
                key={r.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className={`rounded-2xl p-3 border flex items-center gap-3 transition-colors ${
                  r.isPlayer
                    ? 'border-[#C8A84B] bg-[#C8A84B]/8'
                    : 'border-[#2D3748] bg-[#0D1220]'
                }`}
              >
                <div
                  className="w-9 h-9 rounded-lg flex items-center justify-center font-mono text-sm flex-shrink-0"
                  style={{
                    background: r.isPlayer ? '#C8A84B' : `${r.color}20`,
                    color: r.isPlayer ? '#0A0E1A' : r.color,
                  }}
                >
                  {r.position <= 3 ? ['🥇','🥈','🥉'][r.position - 1] : r.position}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline gap-2">
                    <span
                      className="text-sm truncate"
                      style={{
                        fontFamily: "'Playfair Display', Georgia, serif",
                        color: r.isPlayer ? '#C8A84B' : '#F7FAFC',
                        fontWeight: r.isPlayer ? 600 : 400,
                      }}
                    >
                      {r.name}
                    </span>
                    {r.isPlayer && (
                      <span className="text-[9px] text-[#C8A84B] uppercase tracking-widest">You</span>
                    )}
                  </div>
                  <div className="text-[10px] text-[#8899AA] mt-0.5 truncate">
                    {r.founder ? `Founded by ${r.founder}` : ''}
                    {r.flavour && (
                      <span className="hidden sm:inline"> · {r.flavour}</span>
                    )}
                  </div>
                </div>
                <div className="text-right flex-shrink-0">
                  <div
                    className="font-mono text-sm"
                    style={{ color: r.isPlayer ? '#C8A84B' : '#F7FAFC' }}
                  >
                    {fmtCash(r.aum, { decimals: 0 })}
                  </div>
                  <div className="text-[9px] text-[#8899AA] uppercase tracking-widest">AUM</div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  )
}
