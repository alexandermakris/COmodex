import React, { useState } from 'react'

// Correlation: 1 = strong positive, -1 = strong inverse, 0 = low/none
// Format: [row, col, strength (-2..2), explanation]
const ASSETS = ['Crude', 'NatGas', 'Gold', 'Copper', 'Wheat', 'USD']

const CORRELATIONS = {
  'Crude-NatGas':   { val: 0.3,  label: 'Moderate +', note: 'Both sit in the energy complex and share its factor, so they tend to move together. Extreme cold/heat can still decouple them.' },
  'Crude-Gold':     { val: 0.1,  label: 'Low',        note: 'Different complexes (energy vs metals) — only a weak shared market pull links them.' },
  'Crude-Copper':   { val: 0.1,  label: 'Low',        note: 'Energy and metals sit in different complexes — only a weak shared market pull links them.' },
  'Crude-Wheat':    { val: 0.1,  label: 'Low',        note: 'Energy and grains are different complexes — little day-to-day co-movement.' },
  'Crude-USD':      { val: -0.7, label: 'Strong −',   note: 'Oil is priced in USD. A stronger dollar makes oil more expensive for foreign buyers, suppressing demand.' },
  'NatGas-Gold':    { val: 0.1,  label: 'Low',        note: 'Little structural relationship.' },
  'NatGas-Copper':  { val: 0.1,  label: 'Low',        note: 'Different complexes — only a weak shared market pull links them.' },
  'NatGas-Wheat':   { val: 0.1,  label: 'Low',        note: 'Energy and grains are different complexes — little day-to-day co-movement.' },
  'NatGas-USD':     { val: -0.3, label: 'Weak −',     note: 'Global commodity, tends to weaken with USD strength.' },
  'Gold-Copper':    { val: 0.3,  label: 'Moderate +', note: 'Both trade in the metals complex and share its factor, so they tend to drift together.' },
  'Gold-Wheat':     { val: 0.1,  label: 'Low',        note: 'Different complexes — little structural relationship.' },
  'Gold-USD':       { val: -0.8, label: 'Strong −',   note: 'The strongest commodity/dollar relationship. Gold is a dollar hedge — USD up = gold down.' },
  'Copper-Wheat':   { val: 0.1,  label: 'Low',        note: 'Little structural relationship.' },
  'Copper-USD':     { val: -0.5, label: 'Moderate −', note: 'Copper priced in USD and driven by global growth — dollar strength weighs on both.' },
  'Wheat-USD':      { val: -0.3, label: 'Weak −',     note: 'Agricultural commodities are USD-denominated — dollar strength tends to weigh on prices.' },
}

function getCorr(a, b) {
  const key = `${a}-${b}`
  const rkey = `${b}-${a}`
  return CORRELATIONS[key] || CORRELATIONS[rkey] || (a === b ? { val: 1, label: 'Self', note: 'Perfect correlation with itself.' } : { val: 0, label: 'N/A', note: '' })
}

function cellColor(val) {
  if (val >= 0.6) return '#276749'
  if (val >= 0.3) return '#2F855A'
  if (val >= 0.1) return '#2D3748'
  if (val >= -0.1) return '#2D3748'
  if (val >= -0.4) return '#742A2A'
  if (val >= -0.6) return '#9B2C2C'
  return '#C53030'
}

function textColor(val) {
  if (Math.abs(val) >= 0.5) return '#fff'
  return '#A0AEC0'
}

export default function CorrelationMatrix() {
  const [tooltip, setTooltip] = useState(null)

  return (
    <div className="p-4 max-w-3xl mx-auto space-y-6">
      <div>
        <div className="text-text-secondary text-micro uppercase tracking-wider">Education</div>
        <div className="text-h font-semibold mt-1">Correlation Matrix</div>
        <div className="text-data text-text-secondary mt-1">
          How commodity markets move relative to each other. Understanding correlations helps you diversify — and spot when markets are sending conflicting signals.
        </div>
      </div>

      {/* Matrix */}
      <div className="overflow-x-auto">
        <table className="w-full text-center border-collapse">
          <thead>
            <tr>
              <th className="p-2 text-micro text-text-secondary text-left">↓ vs →</th>
              {ASSETS.map(a => <th key={a} className="p-2 text-micro text-text-secondary font-normal">{a}</th>)}
            </tr>
          </thead>
          <tbody>
            {ASSETS.map(row => (
              <tr key={row}>
                <td className="p-2 text-micro text-text-secondary text-left font-semibold">{row}</td>
                {ASSETS.map(col => {
                  const corr = getCorr(row, col)
                  const isSelected = tooltip?.row === row && tooltip?.col === col
                  return (
                    <td
                      key={col}
                      className="p-1 cursor-pointer"
                      onClick={() => setTooltip(isSelected ? null : { row, col, ...corr })}
                    >
                      <div
                        className="rounded text-micro font-mono py-1.5 px-1 transition-all"
                        style={{
                          backgroundColor: row === col ? '#2D3748' : cellColor(corr.val),
                          color: row === col ? '#718096' : textColor(corr.val),
                          outline: isSelected ? '2px solid #C8A84B' : 'none'
                        }}
                      >
                        {row === col ? '—' : corr.val.toFixed(1)}
                      </div>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Tooltip / explainer */}
      {tooltip && (
        <div className="card p-4 border-l-4" style={{ borderColor: tooltip.val >= 0 ? '#48BB78' : '#FC8181' }}>
          <div className="font-semibold text-data">{tooltip.row} ↔ {tooltip.col}: <span style={{ color: tooltip.val >= 0.3 ? '#48BB78' : tooltip.val <= -0.3 ? '#FC8181' : '#A0AEC0' }}>{tooltip.label}</span></div>
          <div className="text-data text-text-secondary mt-1">{tooltip.note}</div>
        </div>
      )}

      {/* Legend */}
      <div className="flex flex-wrap gap-3 text-micro">
        {[['Strong +', '#276749'], ['Moderate +', '#2F855A'], ['Low', '#4A5568'], ['Moderate −', '#9B2C2C'], ['Strong −', '#C53030']].map(([l, c]) => (
          <div key={l} className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded" style={{ backgroundColor: c }} />
            <span className="text-text-secondary">{l}</span>
          </div>
        ))}
      </div>

      {/* Education callout */}
      <div className="card p-4 bg-bg-secondary space-y-2">
        <div className="text-micro uppercase tracking-wider text-text-secondary">How to use correlations when trading</div>
        <div className="text-data text-text-secondary leading-relaxed space-y-2">
          <p><span className="text-gold font-semibold">Confirmation:</span> If you're long crude and the dollar is weakening, that's a tailwind. Aligned correlations strengthen your conviction.</p>
          <p><span className="text-gold font-semibold">Contradiction:</span> If copper is falling but you think global growth is fine, that's a warning sign. Markets usually know something.</p>
          <p><span className="text-gold font-semibold">Diversification:</span> Running long crude AND long copper in a risk-off environment is a concentrated bet, not a diversified portfolio.</p>
        </div>
      </div>
    </div>
  )
}
