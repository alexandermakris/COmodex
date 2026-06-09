import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore, totalEquity } from '../state/store.jsx'
import { extractSignal } from '../engine/brief.js'
import { calendarFor } from '../state/calendar.js'
import { evaluateRank } from '../engine/ranks.js'
import { CITIES } from '../data/cities.js'

function parseBriefToHeadlines(text) {
  const sentences = (text || '').split(/\.\s+/).filter(s => s.trim().length > 20)
  const h1 = sentences[0] ? sentences[0].trim() + '.' : 'Markets open with mixed conditions across the desk.'
  const h2 = sentences[1] ? sentences[1].trim() + '.' : 'Watch key variables before committing this week.'
  const h3 = sentences[2] ? sentences[2].trim() + '.' : 'Position sizing discipline is your edge right now.'
  return [h1, h2, h3]
}

const COMMODITY_LIST = [
  { id: 'CRUDE',  name: 'Crude Oil',   symbol: 'WTI', colour: '#E8A838' },
  { id: 'NATGAS', name: 'Natural Gas', symbol: 'GAS', colour: '#63B3ED' },
  { id: 'GOLD',   name: 'Gold',        symbol: 'XAU', colour: '#A07D18' },
  { id: 'COPPER', name: 'Copper',      symbol: 'CU',  colour: '#BE3A2B' },
  { id: 'WHEAT',  name: 'Wheat',       symbol: 'WHT', colour: '#2E9D5A' },
]

export default function TheCall() {
  const { state, dispatch } = useStore()
  const signal = extractSignal(state)
  const cal = state.calendar || calendarFor(state.dayIndex)
  const rank = evaluateRank(state.stats)
  const cityName = CITIES[state.cityId]?.name || 'London'

  const briefText = state.todayBrief?.text || ''
  const headlines = parseBriefToHeadlines(briefText)

  const [selectedCommodity, setSelectedCommodity] = useState(signal?.commodity || null)
  const [selectedDirection, setSelectedDirection] = useState(signal?.direction || null)
  const [step, setStep] = useState('read') // 'read' | 'position'

  const weekNum = Math.floor((state.dayIndex - 365) / 7) + 1
  const dayNames = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat']
  const dateStr = `Week ${weekNum} · ${dayNames[cal.dayOfWeek]} ${cal.label} · ${cityName}`

  const handleCommit = (commodity, direction) => {
    dispatch({
      type: 'COMMIT_WEEKLY_CALL',
      thesis: '',
      commodity: commodity || selectedCommodity,
      direction: direction || selectedDirection,
    })
  }

  return (
    <div className="min-h-screen bg-[#FCF8EE] flex flex-col">
      {/* Masthead */}
      <div className="border-b-2 border-[#17271B]/20 px-6 pt-8 pb-4 text-center">
        <div className="text-[10px] tracking-[0.3em] text-[#586A5B] uppercase mb-2 font-sans">
          {rank.label} · {cityName}
        </div>
        <h1 className="font-serif text-4xl sm:text-5xl font-bold text-[#17271B] tracking-tight leading-none">
          THE COMMODITY DESK
        </h1>
        <div className="mt-3 flex items-center justify-center gap-4">
          <div className="h-px flex-1 bg-[#17271B]/20 max-w-[80px]" />
          <span className="text-[10px] text-[#586A5B] tracking-widest uppercase font-sans">{dateStr}</span>
          <div className="h-px flex-1 bg-[#17271B]/20 max-w-[80px]" />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-32 max-w-2xl mx-auto w-full pt-6 space-y-6">
        <AnimatePresence mode="popLayout">

          {/* STEP 1: Read the market */}
          {step === 'read' && (
            <motion.div key="read" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="space-y-6">

              {signal && (
                <div className="rounded-lg border px-4 py-3 flex items-start gap-3"
                  style={{ borderColor: signal.colour + '60', backgroundColor: signal.colour + '12' }}>
                  <span className="text-lg flex-shrink-0">{signal.direction === 'long' ? '📈' : '📉'}</span>
                  <div>
                    <div className="font-serif text-base font-semibold" style={{ color: signal.colour }}>
                      {signal.strength === 'strong' ? 'Strong' : 'Moderate'} {signal.direction === 'long' ? 'bullish' : 'bearish'} signal — {signal.commodity}
                    </div>
                    <div className="text-[11px] text-[#586A5B] mt-0.5 leading-relaxed">{signal.reason}</div>
                    {signal.context && (
                      <div className="text-[10px] text-[#586A5B]/60 mt-1 font-mono">{signal.context}</div>
                    )}
                  </div>
                </div>
              )}

              <div className="space-y-4">
                {headlines.map((headline, i) => (
                  <div key={i} className="border-b border-[#17271B]/10 pb-4 last:border-0">
                    <div className="text-[10px] text-[#586A5B]/60 uppercase tracking-widest mb-1 font-sans">
                      {i === 0 ? 'Lead' : i === 1 ? 'Analysis' : 'Watch'}
                    </div>
                    <p className="font-serif text-[15px] text-[#17271B] leading-snug">{headline}</p>
                  </div>
                ))}
              </div>

              {/* Price snapshot */}
              <div className="rounded-lg bg-[#EBE0C6] border border-[#D9CDAC] p-3">
                <div className="text-[10px] text-[#586A5B] uppercase tracking-wider mb-2 font-mono">Monday open</div>
                <div className="grid grid-cols-5 gap-2">
                  {COMMODITY_LIST.map(c => {
                    const price = state.prices?.[c.id]
                    const hist = state.history?.priceHistory?.[c.id] || []
                    const prev = hist[hist.length - 8]?.price
                    const chg = prev && price ? (price - prev) / prev : 0
                    return (
                      <div key={c.id} className="text-center">
                        <div className="text-[9px] font-mono" style={{ color: c.colour }}>{c.symbol}</div>
                        <div className="text-[11px] font-mono text-[#17271B]">{price >= 100 ? price?.toFixed(1) : price?.toFixed(2)}</div>
                        <div className={`text-[9px] font-mono ${chg >= 0 ? 'text-[#1F7A43]' : 'text-[#BE3A2B]'}`}>
                          {chg >= 0 ? '+' : ''}{(chg * 100).toFixed(1)}%
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => handleCommit(null, null)}
                  className="flex-1 py-3 rounded-lg font-serif text-sm text-[#586A5B] border border-[#D9CDAC] hover:border-[#17271B]/30 transition-all"
                >
                  Skip to desk
                </button>
                <button
                  onClick={() => setStep('position')}
                  className="flex-[2] py-3 rounded-lg font-serif text-base font-semibold text-[#FCF8EE] bg-[#17271B] hover:bg-[#2E3C30] transition-all"
                >
                  Make your call →
                </button>
              </div>
            </motion.div>
          )}

          {/* STEP 2: Pick your position — commits immediately on direction select */}
          {step === 'position' && (
            <motion.div key="position" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="space-y-5">
              <div>
                <button onClick={() => setStep('read')} className="text-[11px] text-[#586A5B] hover:text-[#17271B] mb-4 flex items-center gap-1">
                  ← Back to brief
                </button>
                <h2 className="font-serif text-2xl font-bold text-[#17271B]">What's your call?</h2>
                <p className="text-[12px] text-[#586A5B] mt-1">Pick a commodity and a direction. Graded on Friday.</p>
              </div>

              {/* Commodity selector */}
              <div className="space-y-2">
                {COMMODITY_LIST.map(c => {
                  const price = state.prices?.[c.id]
                  const isSelected = selectedCommodity === c.id
                  return (
                    <button
                      key={c.id}
                      onClick={() => setSelectedCommodity(isSelected ? null : c.id)}
                      className={`w-full rounded-lg border p-3 text-left transition-all ${
                        isSelected ? 'border-[#17271B]/60 bg-[#17271B]/8' : 'border-[#D9CDAC] hover:border-[#17271B]/30'
                      }`}
                    >
                      <div className="flex justify-between items-center">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: c.colour }} />
                          <span className="font-serif text-[14px] text-[#17271B]">{c.name}</span>
                        </div>
                        <span className="font-mono text-[12px] text-[#586A5B]">{price >= 100 ? price?.toFixed(2) : price?.toFixed(3)}</span>
                      </div>
                    </button>
                  )
                })}
              </div>

              {/* Direction — selecting commits immediately */}
              {selectedCommodity && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="space-y-2">
                  <div className="text-[11px] text-[#586A5B] uppercase tracking-wider">Direction — tap to commit</div>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: 'long',  label: 'Long',  sub: 'Bullish — price rises', emoji: '▲' },
                      { id: 'short', label: 'Short', sub: 'Bearish — price falls', emoji: '▼' },
                    ].map(d => (
                      <button
                        key={d.id}
                        onClick={() => handleCommit(selectedCommodity, d.id)}
                        className={`rounded-lg border p-3 text-left transition-all ${
                          d.id === 'long'
                            ? 'border-[#1F7A43]/60 bg-[#1F7A43]/10 hover:bg-[#1F7A43]/20'
                            : 'border-[#BE3A2B]/60 bg-[#BE3A2B]/10 hover:bg-[#BE3A2B]/20'
                        }`}
                      >
                        <div className={`text-lg mb-0.5 ${d.id === 'long' ? 'text-[#1F7A43]' : 'text-[#BE3A2B]'}`}>{d.emoji}</div>
                        <div className="font-serif text-[14px] text-[#17271B]">{d.label}</div>
                        <div className="text-[10px] text-[#586A5B]">{d.sub}</div>
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </motion.div>
          )}

        </AnimatePresence>
      </div>
    </div>
  )
}
