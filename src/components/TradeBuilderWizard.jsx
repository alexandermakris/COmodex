// TradeBuilderWizard.jsx — Step-by-step guided trade entry modal.
// Props: { onClose }
// 4 steps: SELECT COMMODITY → DIRECTION + SIZE → THESIS + RISK → CONFIRM

import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { COMMODITIES, COMMODITY_LIST } from '../engine/commodities.js'
import { fmtUSD, fmtPct, pnlColour } from '../utils/format.js'

// ─── Constants ────────────────────────────────────────────────────────────────

const SIZE_OPTIONS   = [5, 10, 15, 20, 25]
const LEVERAGE_OPS   = [1, 2, 5]
const STEP_LABELS    = ['Commodity', 'Size & Direction', 'Thesis & Risk', 'Confirm']

// ─── Step indicator ───────────────────────────────────────────────────────────

function StepDots({ step }) {
  return (
    <div className="flex items-center justify-center gap-2 mb-6">
      {STEP_LABELS.map((label, i) => {
        const done   = i < step
        const active = i === step
        return (
          <div key={i} className="flex flex-col items-center gap-1">
            <div
              className="w-2.5 h-2.5 rounded-full transition-all"
              style={{
                backgroundColor: done
                  ? '#EEB765'
                  : active
                  ? 'transparent'
                  : '#282D33',
                boxShadow: active ? '0 0 0 2px #EEB765' : 'none',
                opacity: done || active ? 1 : 0.5,
              }}
            />
          </div>
        )
      })}
    </div>
  )
}

// ─── Step 1: Select commodity ─────────────────────────────────────────────────

function StepCommodity({ sel, setSel }) {
  return (
    <div className="space-y-4">
      <div>
        <div className="text-micro uppercase tracking-[0.25em] text-text-secondary mb-1">Step 1 of 4</div>
        <div className="text-h font-semibold text-text-primary">Select Commodity</div>
        <div className="text-data text-text-secondary mt-0.5">Choose the market you want to trade.</div>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {COMMODITY_LIST.map(c => {
          const selected = sel.commodity === c.id
          return (
            <button
              key={c.id}
              onClick={() => setSel(s => ({ ...s, commodity: c.id }))}
              className="flex flex-col items-center gap-1.5 p-3 rounded-xl border transition-all"
              style={{
                borderColor: selected ? c.colour : '#282D33',
                backgroundColor: selected ? c.colour + '18' : '#0C141C',
                boxShadow: selected ? `0 0 12px ${c.colour}44` : 'none',
              }}
            >
              <span
                className="mono text-ui font-bold"
                style={{ color: c.colour }}
              >
                {c.symbol}
              </span>
              <span className="text-micro text-text-secondary text-center leading-tight">{c.name}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

// ─── Step 2: Direction + size ─────────────────────────────────────────────────

function StepSize({ sel, setSel }) {
  return (
    <div className="space-y-5">
      <div>
        <div className="text-micro uppercase tracking-[0.25em] text-text-secondary mb-1">Step 2 of 4</div>
        <div className="text-h font-semibold text-text-primary">Direction & Size</div>
        <div className="text-data text-text-secondary mt-0.5">Set your trade direction, position size, and leverage.</div>
      </div>

      {/* Direction */}
      <div className="space-y-2">
        <div className="text-data text-text-secondary uppercase tracking-wider text-micro">Direction</div>
        <div className="flex gap-3">
          {['long', 'short'].map(dir => {
            const active = sel.direction === dir
            const colour = dir === 'long' ? '#48BB78' : '#FC8181'
            return (
              <button
                key={dir}
                onClick={() => setSel(s => ({ ...s, direction: dir }))}
                className="flex-1 py-2.5 rounded-lg border font-semibold text-data uppercase tracking-wider transition-all"
                style={{
                  borderColor: active ? colour : '#282D33',
                  color: active ? colour : '#A6A5A9',
                  backgroundColor: active ? colour + '15' : '#0C141C',
                }}
              >
                {dir}
              </button>
            )
          })}
        </div>
      </div>

      {/* Position size */}
      <div className="space-y-2">
        <div className="text-data text-text-secondary uppercase tracking-wider text-micro">Position Size (% of equity)</div>
        <div className="flex gap-2">
          {SIZE_OPTIONS.map(pct => {
            const active = sel.sizePct === pct
            return (
              <button
                key={pct}
                onClick={() => setSel(s => ({ ...s, sizePct: pct }))}
                className="flex-1 py-2 rounded-lg border text-data font-semibold mono transition-all"
                style={{
                  borderColor: active ? '#EEB765' : '#282D33',
                  color: active ? '#EEB765' : '#A6A5A9',
                  backgroundColor: active ? '#EEB76518' : '#0C141C',
                }}
              >
                {pct}%
              </button>
            )
          })}
        </div>
      </div>

      {/* Leverage */}
      <div className="space-y-2">
        <div className="text-data text-text-secondary uppercase tracking-wider text-micro">Leverage</div>
        <div className="flex gap-2">
          {LEVERAGE_OPS.map(lev => {
            const active = sel.leverage === lev
            return (
              <button
                key={lev}
                onClick={() => setSel(s => ({ ...s, leverage: lev }))}
                className="flex-1 py-2 rounded-lg border text-data font-semibold mono transition-all"
                style={{
                  borderColor: active ? '#EEB765' : '#282D33',
                  color: active ? '#EEB765' : '#A6A5A9',
                  backgroundColor: active ? '#EEB76518' : '#0C141C',
                }}
              >
                {lev}x
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

// ─── Step 3: Thesis + risk ────────────────────────────────────────────────────

function StepThesis({ sel, setSel }) {
  const thesisOk = sel.thesis.length >= 20

  return (
    <div className="space-y-5">
      <div>
        <div className="text-micro uppercase tracking-[0.25em] text-text-secondary mb-1">Step 3 of 4</div>
        <div className="text-h font-semibold text-text-primary">Thesis & Risk Management</div>
        <div className="text-data text-text-secondary mt-0.5">State your view. Set optional stop-loss and take-profit levels.</div>
      </div>

      {/* Thesis textarea */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <div className="text-data text-text-secondary uppercase tracking-wider text-micro">Trading Thesis</div>
          <div className={`text-micro mono ${thesisOk ? 'text-profit' : 'text-text-secondary'}`}>
            {thesisOk ? '✓ Valid' : `${20 - sel.thesis.length} more chars required`}
          </div>
        </div>
        <textarea
          value={sel.thesis}
          onChange={e => setSel(s => ({ ...s, thesis: e.target.value }))}
          placeholder="Why are you making this trade? What's the catalyst? What would prove you wrong?"
          className="w-full bg-bg-secondary border border-border rounded-lg p-3 text-data text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-gold mono resize-none"
          style={{ height: 100 }}
          autoFocus
        />
        <div className="text-micro text-text-secondary mono text-right">{sel.thesis.length} chars</div>
      </div>

      {/* Stop-loss */}
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <div className="text-micro text-text-secondary uppercase tracking-wider">Stop-Loss % <span className="text-text-secondary normal-case tracking-normal">(optional)</span></div>
          <input
            type="number"
            min="0"
            max="50"
            step="0.5"
            value={sel.stopLoss}
            onChange={e => setSel(s => ({ ...s, stopLoss: e.target.value }))}
            placeholder="e.g. 5"
            className="w-full bg-bg-secondary border border-border rounded-lg px-3 py-2 text-data text-text-primary mono focus:outline-none focus:border-loss placeholder:text-text-secondary"
          />
          {sel.stopLoss && (
            <div className="text-micro text-loss mono">-{parseFloat(sel.stopLoss).toFixed(1)}% trigger</div>
          )}
        </div>
        <div className="space-y-1.5">
          <div className="text-micro text-text-secondary uppercase tracking-wider">Take-Profit % <span className="text-text-secondary normal-case tracking-normal">(optional)</span></div>
          <input
            type="number"
            min="0"
            max="100"
            step="0.5"
            value={sel.takeProfit}
            onChange={e => setSel(s => ({ ...s, takeProfit: e.target.value }))}
            placeholder="e.g. 10"
            className="w-full bg-bg-secondary border border-border rounded-lg px-3 py-2 text-data text-text-primary mono focus:outline-none focus:border-profit placeholder:text-text-secondary"
          />
          {sel.takeProfit && (
            <div className="text-micro text-profit mono">+{parseFloat(sel.takeProfit).toFixed(1)}% target</div>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── Step 4: Confirm ──────────────────────────────────────────────────────────

function StepConfirm({ sel, state }) {
  const c = COMMODITIES[sel.commodity]
  const equity = state.cash
  const notional = (equity * (sel.sizePct / 100)) * sel.leverage
  const dirColour = sel.direction === 'long' ? '#48BB78' : '#FC8181'

  // Kelly warning: size > 20% and risk score < 50
  const showKellyWarning = sel.sizePct > 20 && (state.stats?.risk ?? 100) < 50

  const rows = [
    { label: 'Commodity',   value: c ? `${c.symbol} — ${c.name}` : sel.commodity },
    { label: 'Direction',   value: sel.direction.toUpperCase(), colour: dirColour },
    { label: 'Size',        value: `${sel.sizePct}% of equity` },
    { label: 'Leverage',    value: `${sel.leverage}x` },
    { label: 'Est. Notional', value: fmtUSD(notional, { decimals: 0 }) },
  ]

  if (sel.stopLoss)   rows.push({ label: 'Stop-Loss',   value: `-${parseFloat(sel.stopLoss).toFixed(1)}%`,   colour: '#FC8181' })
  if (sel.takeProfit) rows.push({ label: 'Take-Profit', value: `+${parseFloat(sel.takeProfit).toFixed(1)}%`, colour: '#48BB78' })

  return (
    <div className="space-y-4">
      <div>
        <div className="text-micro uppercase tracking-[0.25em] text-text-secondary mb-1">Step 4 of 4</div>
        <div className="text-h font-semibold text-text-primary">Confirm Trade</div>
        <div className="text-data text-text-secondary mt-0.5">Review your order before execution.</div>
      </div>

      {/* Summary table */}
      <div className="bg-bg-secondary border border-border rounded-xl overflow-hidden">
        {rows.map((row, i) => (
          <div
            key={i}
            className="flex items-center justify-between px-4 py-2.5 border-b border-border last:border-0"
          >
            <span className="text-data text-text-secondary">{row.label}</span>
            <span
              className="mono text-data font-semibold"
              style={{ color: row.colour ?? '#FCFBFA' }}
            >
              {row.value}
            </span>
          </div>
        ))}
      </div>

      {/* Thesis snippet */}
      <div className="rounded-lg border border-border bg-bg-secondary p-3">
        <div className="text-micro text-text-secondary uppercase tracking-widest mb-1">Thesis</div>
        <div className="text-data text-text-primary italic leading-relaxed">
          "{sel.thesis.length > 120 ? sel.thesis.slice(0, 120) + '…' : sel.thesis}"
        </div>
      </div>

      {/* Kelly warning */}
      {showKellyWarning && (
        <div
          className="rounded-lg px-4 py-2.5 text-data"
          style={{ backgroundColor: '#F6E05E15', border: '1px solid #F6E05E55', color: '#F6E05E' }}
        >
          Position size exceeds recommended Kelly fraction for your risk score.
        </div>
      )}
    </div>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function TradeBuilderWizard({ onClose }) {
  const { state, dispatch } = useStore()
  const [step, setStep] = React.useState(0)
  const [sel, setSel] = React.useState({
    commodity:  null,
    direction:  'long',
    sizePct:    10,
    leverage:   1,
    thesis:     '',
    stopLoss:   '',
    takeProfit: '',
  })

  // ── Nav helpers ──────────────────────────────────────────────────────────────

  const canNext = (() => {
    if (step === 0) return !!sel.commodity
    if (step === 1) return true
    if (step === 2) return sel.thesis.length >= 20
    return true
  })()

  function handleNext() {
    if (step < 3) setStep(s => s + 1)
  }

  function handleBack() {
    if (step > 0) setStep(s => s - 1)
  }

  function handleExecute() {
    dispatch({
      type:        'OPEN_POSITION',
      commodityId: sel.commodity,
      direction:   sel.direction,
      sizePct:     sel.sizePct,
      leverage:    sel.leverage,
      reasoning:   sel.thesis,
      stopLoss:    sel.stopLoss  ? parseFloat(sel.stopLoss)  / 100 : null,
      takeProfit:  sel.takeProfit ? parseFloat(sel.takeProfit) / 100 : null,
    })
    onClose()
  }

  // ── Step content ─────────────────────────────────────────────────────────────

  const stepContent = [
    <StepCommodity key={0} sel={sel} setSel={setSel} />,
    <StepSize      key={1} sel={sel} setSel={setSel} />,
    <StepThesis    key={2} sel={sel} setSel={setSel} />,
    <StepConfirm   key={3} sel={sel} state={state}  />,
  ]

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.97 }}
        animate={{ opacity: 1, y: 0,  scale: 1    }}
        exit={{ opacity: 0, y: 10 }}
        transition={{ duration: 0.22, ease: 'easeOut' }}
        className="card w-full max-w-xl max-h-[80vh] overflow-y-auto p-6 space-y-0"
        style={{ boxShadow: '0 0 60px rgba(238,183,101,0.12)' }}
      >
        {/* Step dots */}
        <StepDots step={step} />

        {/* Step body */}
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0  }}
            exit={{ opacity: 0, x: -16 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
          >
            {stepContent[step]}
          </motion.div>
        </AnimatePresence>

        {/* Bottom nav */}
        <div className="flex items-center justify-between pt-6">
          <div className="flex gap-2">
            <button onClick={onClose} className="btn text-data">Cancel</button>
            {step > 0 && (
              <button onClick={handleBack} className="btn text-data">← Back</button>
            )}
          </div>
          {step < 3 ? (
            <button
              onClick={handleNext}
              disabled={!canNext}
              className="btn-primary disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Next →
            </button>
          ) : (
            <button
              onClick={handleExecute}
              className="btn-primary px-6 font-semibold animate-pulseGold"
            >
              Execute Trade
            </button>
          )}
        </div>
      </motion.div>
    </div>
  )
}
