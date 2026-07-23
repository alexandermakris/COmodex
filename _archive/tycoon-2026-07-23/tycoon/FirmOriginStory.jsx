// FirmOriginStory.jsx — Tycoon T4: Firm Origin Story
//
// A permanent "About this firm" page. Composes a 4-paragraph
// narrative from the founder profile + chosen strategy + creation
// date + first hires + first big trade. Shareable + screenshottable.

import React, { useMemo } from 'react'
import { motion } from 'framer-motion'
import {
  gold, surface, text as ink, type as type_, cls,
} from '../../styles/tokens.js'

function fmtYear(ts) {
  try { return new Date(ts).getFullYear() } catch { return '—' }
}

function fmtDate(ts) {
  try {
    return new Date(ts).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })
  } catch { return '—' }
}

function dollars(n) {
  if (!Number.isFinite(n)) return '$0'
  if (Math.abs(n) >= 1e9) return `$${(n / 1e9).toFixed(1)}B`
  if (Math.abs(n) >= 1e6) return `$${(n / 1e6).toFixed(1)}M`
  if (Math.abs(n) >= 1e3) return `$${(n / 1e3).toFixed(0)}k`
  return `$${Math.round(n)}`
}

const STRATEGY_NARRATIVE = {
  prime_brokerage: 'a credibility play — prime-brokered out of the box, a deliberate signal to LPs that institutional governance came first.',
  contrarian: 'a deliberate contrarian shop — built to fade consensus when the herd ran hottest.',
  conservative: 'a slow-grow conservative house — quiet returns, steady letters, no headlines.',
  aggressive: 'an aggressive book from day one — concentration, conviction, willingness to be wrong loudly.',
  quant: 'a quant-led desk — model-first, intuition-second, hires picked from physics PhDs.',
  default: 'a generalist commodity firm built around the founder\'s conviction.',
}

export default function FirmOriginStory({ state, onClose }) {
  const founder = state.founderProfile?.name || 'The founder'
  const firmName = state.firmName || 'The firm'
  const strategyKey = state.strategyKey || 'default'
  const strategyLine = STRATEGY_NARRATIVE[strategyKey] || STRATEGY_NARRATIVE.default
  const founded = state.createdAt || Date.now()
  const firstHires = useMemo(() => (state.traders || []).slice(0, 3), [state.traders])
  const aum = (state.lps || []).reduce((s, l) => s + l.allocation, 0) + (state.retained || 0)

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8 overflow-y-auto"
      style={{ background: 'rgba(0,0,0,0.78)' }}
      onClick={onClose}
    >
      <motion.div
        onClick={e => e.stopPropagation()}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl w-full max-w-2xl my-8"
        style={{
          background: `linear-gradient(165deg, ${surface.warm} 0%, ${surface.raised} 100%)`,
          border: `1px solid ${gold.edge}`,
        }}
      >
        <div className="px-7 sm:px-10 py-7 sm:py-9">
          <div
            className="mb-2"
            style={{
              color: gold.warm,
              fontSize: 11,
              letterSpacing: '0.32em',
              textTransform: 'uppercase',
              fontFamily: type_.mono,
            }}
          >
            Founded {fmtYear(founded)} · {state.cityId || 'London'}
          </div>
          <h1
            className="mb-7"
            style={{
              color: gold.base,
              fontFamily: type_.serif,
              fontSize: 'clamp(2rem, 5vw, 2.8rem)',
              fontWeight: 500,
              lineHeight: 1.05,
              letterSpacing: '-0.02em',
            }}
          >
            {firmName}
          </h1>

          <div className="flex flex-col gap-4" style={{ color: ink.body, fontFamily: type_.serif, fontSize: 16, lineHeight: 1.6 }}>
            <p>
              {firmName} was founded on {fmtDate(founded)} by <strong style={{ color: ink.hi }}>{founder}</strong> — {strategyLine}
            </p>
            {firstHires.length > 0 && (
              <p>
                The first hires were{' '}
                {firstHires.map((t, i) => (
                  <span key={t.id || i}>
                    <strong style={{ color: ink.hi }}>{t.name || `Trader ${i + 1}`}</strong>
                    {i < firstHires.length - 2 ? ', ' : i === firstHires.length - 2 ? ' and ' : ''}
                  </span>
                ))}
                — three names that would shape every desk decision in the firm's first year.
              </p>
            )}
            <p>
              The firm currently runs <strong style={{ color: gold.warm, fontFamily: type_.mono }}>{dollars(aum)}</strong> across {(state.lps || []).length} LP{(state.lps || []).length === 1 ? '' : 's'}, and trades out of the {state.officeKey || 'starter'} office in {state.cityId || 'London'}.
            </p>
            <p className="italic" style={{ color: ink.muted }}>
              The full firm history lives in the Boardroom + EventLog. Every quarter, every hire, every redemption — preserved.
            </p>
          </div>

          <button
            onClick={onClose}
            className="mt-8 px-5 py-2.5 rounded-full text-[12px]"
            style={{
              background: surface.deep,
              color: gold.warm,
              border: `1px solid ${gold.edge}`,
              fontFamily: type_.mono,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
            }}
          >
            Close
          </button>
        </div>
      </motion.div>
    </div>
  )
}
