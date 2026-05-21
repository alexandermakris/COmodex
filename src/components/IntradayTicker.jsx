import React, { useEffect, useMemo, useState, useRef } from 'react'
import { useStore } from '../state/store.jsx'
import { COMMODITY_LIST, COMMODITIES } from '../engine/commodities.js'
import { fmtUSD } from '../utils/format.js'
import { mulberry32 } from '../engine/prng.js'
import { commodityPoolForFirm } from '../data/firms.js'

export default function IntradayTicker() {
  const { state } = useStore()
  // Career v2 — only tick commodities in the player's firm pool.
  const pool = useMemo(() => commodityPoolForFirm(state.firmId), [state.firmId])
  const listed = useMemo(() => COMMODITY_LIST.filter(c => pool.includes(c.id)), [pool])

  const [tickPrices, setTickPrices] = useState(() => ({ ...state.prices }))

  // Reset to actual prices on new day
  useEffect(() => {
    setTickPrices({ ...state.prices })
  }, [state.dayIndex])

  // Jitter interval
  useEffect(() => {
    const id = setInterval(() => {
      setTickPrices(prev => {
        const next = { ...prev }
        for (const c of listed) {
          const current = next[c.id]
          if (current == null) continue
          const jitter = (Math.random() - 0.5) * 2 * 0.003 // ±0.3% max
          next[c.id] = current * (1 + jitter)
        }
        return next
      })
    }, 1400)
    return () => clearInterval(id)
  }, [])

  // Only render when there are open positions
  if (!state.positions?.length) return null

  // Live open P&L using tick prices
  const liveOpenPnl = state.positions.reduce((sum, pos) => {
    if (pos.type === 'spread' || pos.type === 'option') return sum
    const tickPrice = tickPrices[pos.commodityId]
    if (tickPrice == null || pos.entryPrice == null) return sum
    const move = (tickPrice - pos.entryPrice) / pos.entryPrice
    const pnl = move * pos.notional * (pos.direction === 'long' ? 1 : -1)
    return sum + pnl
  }, 0)

  const pnlClass = liveOpenPnl >= 0 ? 'text-profit' : 'text-loss'
  const pulse = Math.abs(liveOpenPnl) > 1000

  return (
    <div className="card p-4">
      {/* Header */}
      <div className="flex items-center gap-2 mb-3">
        <span className="inline-block w-2 h-2 rounded-full bg-profit animate-pulse" />
        <span className="text-h">Live Market — Trading Window Open</span>
      </div>

      {/* Commodity grid */}
      <div className="grid grid-cols-2 gap-1.5 mb-4">
        {listed.map(c => {
          const tick = tickPrices[c.id]
          const dayStart = state.prices?.[c.id]
          if (tick == null) return null
          const isUp = tick >= (dayStart ?? tick)
          return (
            <div
              key={c.id}
              className="flex items-center justify-between bg-bg-secondary border border-border rounded px-2 py-1.5"
            >
              <span className="mono text-micro font-semibold" style={{ color: c.colour }}>
                {c.symbol}
              </span>
              <div className="flex items-center gap-1.5">
                <span className="mono text-micro text-text-primary">
                  {tick.toFixed(tick < 10 ? 3 : tick < 100 ? 2 : 0)}
                </span>
                <span className={`text-micro font-bold ${isUp ? 'text-profit' : 'text-loss'}`}>
                  {isUp ? '▲' : '▼'}
                </span>
              </div>
            </div>
          )
        })}
      </div>

      {/* Live P&L */}
      <div className="border-t border-border pt-3">
        <div className="flex items-center justify-between">
          <span className="text-micro text-text-secondary uppercase tracking-wider">Live Open P&L</span>
          <span
            className={`mono text-data font-bold ${pnlClass} ${pulse ? 'animate-pulse' : ''}`}
          >
            {fmtUSD(liveOpenPnl, { sign: true, decimals: 0 })}
          </span>
        </div>
      </div>

      {/* Disclaimer */}
      <div className="mt-2 text-micro text-text-secondary italic">
        Intraday ticks — end-of-day price settles positions
      </div>
    </div>
  )
}
