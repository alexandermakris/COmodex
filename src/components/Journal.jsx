import React from 'react'
import { useStore } from '../state/store.jsx'
import { COMMODITIES } from '../engine/commodities.js'
import { fmtUSD, fmtPct, pnlColour } from '../utils/format.js'

function AutoDailyNarrative({ state }) {
  // Generate a narrative entry for each of the last 5 days using available data
  const entries = []
  const trades = state.closedTrades || []
  const journal = state.journal || []
  const timeline = state.careerTimeline || []

  // Get recent journal entries (last 10, grouped by day)
  const recentJournal = journal.slice(-20)
  const byDay = {}
  for (const j of recentJournal) {
    if (!byDay[j.day]) byDay[j.day] = []
    byDay[j.day].push(j)
  }

  // Build narrative for each recent day
  const days = Object.keys(byDay).sort((a, b) => b - a).slice(0, 5)
  for (const dayKey of days) {
    const dayEntries = byDay[dayKey]
    const opens = dayEntries.filter(e => e.kind === 'open')
    const closes = dayEntries.filter(e => e.kind === 'close')
    const events = dayEntries.filter(e => e.kind === 'event' || e.kind === 'card')

    let narrative = `Day ${dayKey}. `
    if (opens.length > 0) narrative += `Opened ${opens.length} position${opens.length > 1 ? 's' : ''}. `
    if (closes.length > 0) {
      const profitableCloses = closes.filter(e => e.pnl > 0)
      narrative += `Closed ${closes.length} trade${closes.length > 1 ? 's' : ''}${profitableCloses.length > 0 ? ` (${profitableCloses.length} profitable)` : ''}. `
    }
    if (events.length > 0) narrative += `${events.length} market event${events.length > 1 ? 's' : ''} on the desk. `
    if (narrative === `Day ${dayKey}. `) narrative += 'Quiet session. No significant activity recorded.'

    entries.push({ day: dayKey, text: narrative.trim() })
  }

  if (entries.length === 0) return null

  return (
    <div className="card p-4">
      <div className="text-text-secondary text-micro uppercase tracking-wider mb-3">Daily Narrative — Auto-generated</div>
      <div className="space-y-2">
        {entries.map((e, i) => (
          <div key={i} className="flex gap-3 border-b border-border pb-2 last:border-0 last:pb-0">
            <span className="mono text-gold text-micro flex-none w-10">D{e.day}</span>
            <span className="text-data text-text-secondary leading-relaxed">{e.text}</span>
          </div>
        ))}
      </div>
      <div className="mt-3 text-micro text-text-secondary italic">
        Tip: In real trading, journaling your reasoning and emotional state daily is one of the highest-leverage habits for improvement.
      </div>
    </div>
  )
}

function JournalInsights({ state }) {
  const trades = state.closedTrades || []
  if (trades.length < 3) {
    return <div className="text-data text-text-secondary">Place at least 3 trades to see patterns in your journal.</div>
  }

  const withReasoning = trades.filter(t => t.reasoning && t.reasoning.length > 30)
  const withStops = trades.filter(t => t.stopLoss)
  const winners = trades.filter(t => t.pnl > 0)
  const avgHoldWin = winners.length > 0 ? winners.reduce((s, t) => s + ((t.exitDay || t.closedDay || 0) - (t.openedDay || 0)), 0) / winners.length : 0
  const losers = trades.filter(t => t.pnl <= 0)
  const avgHoldLoss = losers.length > 0 ? losers.reduce((s, t) => s + ((t.exitDay || t.closedDay || 0) - (t.openedDay || 0)), 0) / losers.length : 0

  const insights = []
  if (withReasoning.length / trades.length < 0.5) {
    insights.push(`Only ${Math.round(withReasoning.length / trades.length * 100)}% of your trades have a written thesis. Traders with documented reasoning improve faster — it creates accountability.`)
  } else {
    insights.push(`${Math.round(withReasoning.length / trades.length * 100)}% of your trades have a written thesis. This is a strong process habit — keep it.`)
  }
  if (withStops.length / trades.length < 0.5) {
    insights.push(`${Math.round((1 - withStops.length / trades.length) * 100)}% of trades had no stop-loss. This is the single most common cause of large losses in commodity trading.`)
  }
  if (avgHoldLoss > avgHoldWin && winners.length > 0 && losers.length > 0) {
    insights.push(`You hold losing trades ${avgHoldLoss.toFixed(1)} days on average vs ${avgHoldWin.toFixed(1)} days for winners. The classic mistake: cutting winners short and holding losers too long.`)
  }

  return (
    <div className="space-y-2">
      {insights.map((ins, i) => (
        <div key={i} className="flex gap-2 items-start text-data text-text-secondary">
          <span className="text-[#C8A84B] flex-none mt-0.5">·</span>
          <span>{ins}</span>
        </div>
      ))}
    </div>
  )
}

function LossBook({ state }) {
  const entries = (state.lossBook || []).slice().reverse().slice(0, 12)
  if (entries.length === 0) return null
  return (
    <div className="card p-4">
      <div className="text-text-secondary text-micro uppercase tracking-wider mb-1">Loss book</div>
      <div className="text-data text-text-secondary mb-3">Your recorded autopsies. The tell is the driver that was already moving against each position.</div>
      <div className="space-y-3">
        {entries.map((a, i) => {
          const c = COMMODITIES[a.believed?.commodityId]
          return (
            <div key={a.tradeId || i} className="border-b border-border pb-3 last:border-0 last:pb-0">
              <div className="flex items-center justify-between">
                <span className="text-data">
                  <span className="mono text-gold text-micro mr-2">D{a.day}</span>
                  <span style={{ color: c?.colour }}>{c?.symbol || a.believed?.commodityId}</span>
                  <span className="text-micro uppercase text-text-secondary ml-1.5">{a.believed?.direction}</span>
                </span>
                <span className={`mono text-micro ${pnlColour(a.happened?.pnl)}`}>{fmtUSD(a.happened?.pnl, { sign: true, decimals: 0 })}</span>
              </div>
              {a.tell?.text && (
                <div className="text-micro text-text-secondary italic mt-1.5">{a.tell.text}</div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default function Journal() {
  const { state } = useStore()
  const trades = state.closedTrades.slice().reverse()

  // Load player entries from localStorage
  const [playerEntries, setPlayerEntries] = React.useState(() => {
    try {
      return JSON.parse(localStorage.getItem('cmod_journal_entries') || '[]')
    } catch { return [] }
  })
  const [newEntry, setNewEntry] = React.useState('')
  const [entryDay, setEntryDay] = React.useState(null)

  const saveEntry = () => {
    if (!newEntry.trim()) return
    const entry = {
      day: state.dayIndex,
      date: new Date().toISOString(),
      text: newEntry.trim(),
      id: Date.now(),
    }
    const updated = [entry, ...playerEntries].slice(0, 50)  // keep last 50
    setPlayerEntries(updated)
    localStorage.setItem('cmod_journal_entries', JSON.stringify(updated))
    setNewEntry('')
  }

  const deleteEntry = (id) => {
    const updated = playerEntries.filter(e => e.id !== id)
    setPlayerEntries(updated)
    localStorage.setItem('cmod_journal_entries', JSON.stringify(updated))
  }

  return (
    <div className="p-3 space-y-3 max-w-[1200px] mx-auto">
      <div className="card p-4">
        <div className="text-text-secondary text-micro uppercase tracking-wider">Trade Journal</div>
        <div className="text-data text-text-secondary">Every closed trade and the reasoning you typed at execution. After close, the journal records whether the variable you cited actually moved.</div>
      </div>

      <div className="card p-4 space-y-3">
        <div className="text-text-secondary text-micro uppercase tracking-wider">My Trading Notes</div>
        <div className="space-y-2">
          <textarea
            value={newEntry}
            onChange={e => setNewEntry(e.target.value)}
            placeholder="What happened today? What did you get right? What would you do differently?"
            className="w-full bg-bg-secondary border border-border rounded-lg p-3 text-data text-xs focus:outline-none focus:border-gold mono resize-none h-20"
            onKeyDown={e => { if (e.key === 'Enter' && e.metaKey) saveEntry() }}
          />
          <div className="flex justify-between items-center">
            <span className="text-[9px] text-text-secondary mono">Day {state.dayIndex} · ⌘↵ to save</span>
            <button onClick={saveEntry} disabled={!newEntry.trim()} className="text-xs px-3 py-1 rounded border border-gold/40 text-gold hover:bg-gold/10 disabled:opacity-40 transition-all">
              Save note
            </button>
          </div>
        </div>
        {playerEntries.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-border">
            {playerEntries.slice(0, 10).map(e => (
              <div key={e.id} className="group flex gap-2 items-start">
                <span className="text-[9px] text-gold mono flex-shrink-0 mt-0.5">D{e.day}</span>
                <span className="text-[10px] text-text-secondary leading-relaxed flex-1">{e.text}</span>
                <button
                  onClick={() => deleteEntry(e.id)}
                  className="text-text-secondary/30 hover:text-red-400 text-[10px] opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0"
                >✕</button>
              </div>
            ))}
          </div>
        )}
      </div>

      <AutoDailyNarrative state={state} />

      <div className="card p-0 overflow-hidden">
        <table className="w-full text-data">
          <thead className="bg-bg-secondary text-text-secondary">
            <tr>
              <th className="text-left p-2">Day</th>
              <th className="text-left p-2">Symbol</th>
              <th className="text-left p-2">Dir</th>
              <th className="text-left p-2">Entry</th>
              <th className="text-left p-2">Exit</th>
              <th className="text-left p-2">P&L</th>
              <th className="text-left p-2">Reasoning</th>
              <th className="text-left p-2">Retrospective</th>
            </tr>
          </thead>
          <tbody>
            {trades.length === 0 && (
              <tr><td colSpan="8" className="p-4 text-center text-text-secondary">No closed trades yet.</td></tr>
            )}
            {trades.map(t => {
              const c = COMMODITIES[t.commodityId]
              return (
                <tr key={t.id} className="border-t border-border">
                  <td className="p-2 mono">{t.openedDay}–{t.exitDay}</td>
                  <td className="p-2"><span style={{ color: c.colour }}>{c.symbol}</span></td>
                  <td className="p-2 mono">{t.direction}</td>
                  <td className="p-2 mono">{t.entryPrice.toFixed(2)}</td>
                  <td className="p-2 mono">{t.exitPrice.toFixed(2)}</td>
                  <td className={`p-2 mono ${pnlColour(t.pnl)}`}>{fmtUSD(t.pnl, { sign: true, decimals: 0 })}</td>
                  <td className="p-2 italic max-w-[20rem]" title={t.reasoning}>
                    <span className="line-clamp-2 text-micro">"{t.reasoning || '—'}"</span>
                  </td>
                  <td className="p-2 text-text-secondary">{t.retrospective ? `${t.retrospective.variable} moved ${t.retrospective.delta > 0 ? '+' : ''}${t.retrospective.delta.toFixed(2)}` : '—'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <LossBook state={state} />

      <div className="card p-4">
        <div className="text-text-secondary text-micro uppercase tracking-wider">Narrative log</div>
        <div className="mt-2 max-h-[40vh] overflow-auto space-y-1">
          {state.journal.slice().reverse().map((j, i) => (
            <div key={i} className="text-data flex gap-2">
              <span className="mono text-gold w-12">D{j.day}</span>
              <span className={j.kind === 'open' ? 'text-profit' : j.kind === 'close' ? 'text-loss' : 'text-text-primary'}>{j.text}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="card p-4">
        <div className="text-text-secondary text-micro uppercase tracking-wider mb-2">Learning from your journal</div>
        <JournalInsights state={state} />
      </div>
    </div>
  )
}
