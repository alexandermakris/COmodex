// LifestylePanel — overlay opened from the run UI to browse, buy, and
// view owned assets. Opens via the 💼 button on the QuickLifeRun status strip.

import React, { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  LIFESTYLE_ASSETS,
  ASSET_CATEGORIES,
  assetById,
  totalUpkeep,
  totalAssetValue,
} from '../../data/lifestyleAssets.js'

function fmtCash(n) {
  const sign = n < 0 ? '-' : ''
  const abs = Math.abs(n)
  if (abs >= 1_000_000) return `${sign}£${(abs / 1_000_000).toFixed(2)}m`
  if (abs >= 1_000)     return `${sign}£${(abs / 1000).toFixed(1)}k`
  return `${sign}£${abs}`
}

export default function LifestylePanel({ run, onPurchase, onClose }) {
  const [tab, setTab] = useState('property')
  const owned = run.ownedAssets || []
  const cash = run.scores.cash

  const ownedValue = totalAssetValue(owned)
  const yearlyUpkeep = totalUpkeep(owned)

  const assets = useMemo(
    () => LIFESTYLE_ASSETS.filter(a => a.category === tab).sort((a, b) => a.price - b.price),
    [tab],
  )

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-[#0A0E1A]/95 backdrop-blur-md overflow-y-auto"
    >
      <div className="max-w-3xl mx-auto px-4 py-6 pb-24">
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div>
            <div className="text-[10px] tracking-[0.4em] text-[#C8A84B]/70 uppercase">
              Lifestyle
            </div>
            <h2
              className="text-2xl"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              What money buys
            </h2>
          </div>
          <button
            onClick={onClose}
            className="text-[#A0AEC0] hover:text-[#F7FAFC] text-sm"
          >
            Back to year ✕
          </button>
        </div>

        {/* Wallet strip */}
        <div className="grid grid-cols-3 gap-2 mb-6">
          <Stat label="Cash" value={fmtCash(cash)} good={cash >= 0} />
          <Stat label="Asset value" value={fmtCash(ownedValue)} />
          <Stat label="Annual upkeep" value={fmtCash(yearlyUpkeep)} bad={yearlyUpkeep > 0} />
        </div>

        {/* Owned section */}
        {owned.length > 0 && (
          <section className="mb-7">
            <div className="text-[10px] tracking-[0.3em] text-[#8899AA] uppercase mb-2">
              Owned ({owned.length})
            </div>
            <div className="space-y-2">
              {owned.map(id => {
                const a = assetById(id)
                if (!a) return null
                return (
                  <div
                    key={id}
                    className="bg-[#0D1220] border border-[#C8A84B]/30 rounded-xl px-4 py-3 flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="text-2xl flex-shrink-0">{a.emoji}</div>
                      <div className="min-w-0">
                        <div className="text-sm text-[#F7FAFC] truncate">{a.name}</div>
                        <div className="text-[10px] text-[#8899AA]">
                          {a.city ? `${a.city} · ` : ''}Upkeep {fmtCash(a.upkeep)}/yr · Prestige {a.prestige}
                        </div>
                      </div>
                    </div>
                    <div className="font-mono text-xs text-[#A0AEC0] flex-shrink-0 ml-2">
                      {fmtCash(a.price)}
                    </div>
                  </div>
                )
              })}
            </div>
          </section>
        )}

        {/* Category tabs */}
        <div className="flex gap-2 mb-3 overflow-x-auto pb-1">
          {ASSET_CATEGORIES.map(cat => (
            <button
              key={cat.id}
              onClick={() => setTab(cat.id)}
              className={`flex-shrink-0 px-3 py-2 rounded-lg text-xs border transition-colors ${
                tab === cat.id
                  ? 'border-[#C8A84B] text-[#C8A84B] bg-[#C8A84B]/10'
                  : 'border-[#2D3748] text-[#A0AEC0] hover:border-[#4a5568]'
              }`}
            >
              <span className="mr-1.5">{cat.emoji}</span>{cat.label}
            </button>
          ))}
        </div>

        {/* Shop list */}
        <div className="space-y-2">
          {assets.map(a => {
            const isOwned = owned.includes(a.id)
            const canAfford = cash >= a.price
            return (
              <div
                key={a.id}
                className={`bg-[#0D1220] border rounded-xl px-4 py-3 flex items-center justify-between transition-colors ${
                  isOwned
                    ? 'border-[#48BB78]/40 opacity-50'
                    : canAfford
                    ? 'border-[#2D3748] hover:border-[#C8A84B]/50'
                    : 'border-[#2D3748] opacity-50'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="text-2xl flex-shrink-0">{a.emoji}</div>
                  <div className="min-w-0">
                    <div className="text-sm text-[#F7FAFC] truncate flex items-center gap-2">
                      {a.name}
                      {a.city && (
                        <span className="text-[9px] text-[#8899AA] tracking-widest uppercase">
                          {a.city}
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-[#8899AA] truncate">
                      {a.description}
                    </div>
                    {a.upkeep > 0 && (
                      <div className="text-[10px] text-[#A0AEC0] mt-0.5">
                        Upkeep {fmtCash(a.upkeep)}/yr · Prestige {a.prestige}
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1 flex-shrink-0 ml-3">
                  <div className="font-mono text-xs text-[#F7FAFC]">{fmtCash(a.price)}</div>
                  {isOwned ? (
                    <span className="text-[10px] text-[#48BB78] uppercase tracking-widest">Owned</span>
                  ) : (
                    <button
                      onClick={() => onPurchase(a.id)}
                      disabled={!canAfford}
                      className={`text-[11px] px-3 py-1 rounded-md transition ${
                        canAfford
                          ? 'bg-[#C8A84B] text-[#0A0E1A] hover:bg-[#d4b860]'
                          : 'bg-[#1a1f2e] text-[#4a5568] cursor-not-allowed'
                      }`}
                    >
                      {canAfford ? 'Buy' : 'Too rich'}
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </motion.div>
  )
}

function Stat({ label, value, good, bad }) {
  const colour = bad ? 'text-[#FC8181]' : good ? 'text-[#48BB78]' : 'text-[#F7FAFC]'
  return (
    <div className="bg-[#0D1220] border border-[#2D3748] rounded-xl px-3 py-2">
      <div className="text-[9px] text-[#8899AA] uppercase tracking-widest">{label}</div>
      <div className={`font-mono text-sm mt-0.5 ${colour}`}>{value}</div>
    </div>
  )
}
