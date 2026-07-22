import React from 'react'
import { useStore } from '../state/store.jsx'
import { COMMODITIES } from '../engine/commodities.js'
import { fmtUSD, pnlColour } from '../utils/format.js'
import { cls } from '../styles/tokens.js'

const STORAGE_KEY = 'commodex_journal_entries'
const LEGACY_STORAGE_KEY = 'cmod_journal_entries'

function loadEntries() {
  try {
    const current = localStorage.getItem(STORAGE_KEY)
    if (current) return JSON.parse(current)
  } catch { return [] }
  // Migrate the legacy key only after its payload parses — a corrupt value
  // must not be destroyed before we know the copy is good.
  try {
    const legacy = localStorage.getItem(LEGACY_STORAGE_KEY)
    if (legacy) {
      const parsed = JSON.parse(legacy)
      localStorage.setItem(STORAGE_KEY, legacy)
      localStorage.removeItem(LEGACY_STORAGE_KEY)
      return parsed
    }
  } catch {}
  return []
}

const COUNT_WORDS = ['None', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight']
const countWord = (n) => COUNT_WORDS[n] || String(n)
const capitalise = (s) => s.charAt(0).toUpperCase() + s.slice(1)

function tradeName(t) {
  if (t.commodityId) return t.commodityId.toLowerCase()
  if (t.legA) return `${t.legA}/${t.legB}`.toLowerCase()
  return 'position'
}

function deskNoteForDay(day, dayJournal, state) {
  const closedTrades = state.closedTrades || []
  const positions = state.positions || []
  const prices = state.prices || {}
  const isToday = day === state.dayIndex
  const parts = []

  if (isToday && positions.length > 0) {
    parts.push(`${countWord(positions.length)} on.`)
  }

  const opened = [...closedTrades, ...positions].filter(p => p.openedDay === day)
  if (opened.length > 0) {
    const list = opened.slice(0, 3).map(p => `${tradeName(p)}${p.direction ? ` ${p.direction}` : ''}`).join(', ')
    const overflow = opened.length > 3 ? `, +${opened.length - 3} more` : ''
    parts.push(`Put on ${list}${overflow}.`)
  }

  const closed = closedTrades.filter(t => t.exitDay === day).sort((a, b) => Math.abs(b.pnl || 0) - Math.abs(a.pnl || 0))
  for (const t of closed.slice(0, 2)) {
    const pnl = t.pnl || 0
    const verb = pnl >= 0 ? 'Booked' : 'Cut'
    parts.push(`${verb} the ${tradeName(t)}${t.direction ? ` ${t.direction}` : ''} ${fmtUSD(pnl, { sign: true, decimals: 0 })}.`)
  }
  if (closed.length > 2) {
    const restNet = closed.slice(2).reduce((s, t) => s + (t.pnl || 0), 0)
    parts.push(`${closed.length - 2} smaller exit${closed.length - 2 > 1 ? 's' : ''}, ${fmtUSD(restNet, { sign: true, decimals: 0 })} net.`)
  }

  const headlines = dayJournal.filter(e => e.kind === 'event' || e.kind === 'card').length
  if (headlines > 0) {
    parts.push(headlines === 1 ? 'One headline crossed the tape.' : `Noisy tape — ${headlines} headlines.`)
  }

  if (isToday && positions.length > 0) {
    const marked = positions.filter(p =>
      p.commodityId && Number.isFinite(prices[p.commodityId]) && Number.isFinite(p.entryPrice)
    )
    const underwater = marked.filter(p =>
      (prices[p.commodityId] - p.entryPrice) * (p.direction === 'short' ? -1 : 1) < 0
    )
    if (underwater.length === 1) parts.push(`${capitalise(tradeName(underwater[0]))} still underwater.`)
    else if (underwater.length > 1) parts.push(`${underwater.length} of ${positions.length} underwater.`)
    else if (marked.length > 0) parts.push('Book is green.')
  }

  if (parts.length === 0) return 'Flat. Watched the screens.'
  return parts.join(' ')
}

function AutoDailyNarrative({ state }) {
  const journal = state.journal || []

  const byDay = {}
  for (const j of journal.slice(-20)) {
    if (!byDay[j.day]) byDay[j.day] = []
    byDay[j.day].push(j)
  }

  const days = Object.keys(byDay).sort((a, b) => b - a).slice(0, 5)
  const entries = days.map(dayKey => ({
    day: dayKey,
    text: deskNoteForDay(Number(dayKey), byDay[dayKey], state),
  }))

  if (entries.length === 0) return null

  return (
    <div className="card p-4">
      <div className="text-text-secondary text-micro uppercase tracking-wider mb-3">Desk notes — auto-filed</div>
      <div className="space-y-2">
        {entries.map((e, i) => (
          <div key={i} className="flex gap-3 border-b border-border pb-2 last:border-0 last:pb-0">
            <span className="mono text-gold text-micro flex-none w-10">D{e.day}</span>
            <span className="text-data text-text-secondary leading-relaxed">{e.text}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function JournalInsights({ state }) {
  const trades = state.closedTrades || []
  if (trades.length < 3) {
    return <div className="text-data text-text-secondary">Three closed trades before the tape says anything about you.</div>
  }

  const withReasoning = trades.filter(t => t.reasoning && t.reasoning.length > 30)
  const withStops = trades.filter(t => t.stopLoss)
  const winners = trades.filter(t => t.pnl > 0)
  const avgHoldWin = winners.length > 0 ? winners.reduce((s, t) => s + ((t.exitDay || t.closedDay || 0) - (t.openedDay || 0)), 0) / winners.length : 0
  const losers = trades.filter(t => t.pnl <= 0)
  const avgHoldLoss = losers.length > 0 ? losers.reduce((s, t) => s + ((t.exitDay || t.closedDay || 0) - (t.openedDay || 0)), 0) / losers.length : 0

  const insights = []
  if (withReasoning.length / trades.length < 0.5) {
    insights.push(`${Math.round(withReasoning.length / trades.length * 100)}% of trades went on with a written thesis. The rest were vibes.`)
  } else {
    insights.push(`${Math.round(withReasoning.length / trades.length * 100)}% of trades carried a written thesis. Keep the paper trail.`)
  }
  if (withStops.length / trades.length < 0.5) {
    insights.push(`${Math.round((1 - withStops.length / trades.length) * 100)}% of trades ran without a stop. That's how blowups start.`)
  }
  if (avgHoldLoss > avgHoldWin && winners.length > 0 && losers.length > 0) {
    insights.push(`Losers held ${avgHoldLoss.toFixed(1)} days on average, winners ${avgHoldWin.toFixed(1)}. Cutting flowers, watering weeds.`)
  }

  return (
    <div className="space-y-2">
      {insights.map((ins, i) => (
        <div key={i} className="flex gap-2 items-start text-data text-text-secondary">
          <span className="text-gold flex-none mt-0.5">·</span>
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

  const [playerEntries, setPlayerEntries] = React.useState(loadEntries)
  const [newEntry, setNewEntry] = React.useState('')

  const persist = (entries) => {
    setPlayerEntries(entries)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries))
  }

  const saveEntry = () => {
    if (!newEntry.trim()) return
    const entry = {
      day: state.dayIndex,
      date: new Date().toISOString(),
      text: newEntry.trim(),
      id: Date.now(),
    }
    persist([entry, ...playerEntries].slice(0, 50))  // keep last 50
    setNewEntry('')
  }

  const deleteEntry = (id) => {
    persist(playerEntries.filter(e => e.id !== id))
  }

  return (
    <div className="p-3 space-y-3 max-w-[1200px] mx-auto pb-24">
      <header className="px-1 pt-2">
        <div className={cls.ceremonialLabel}>Career desk</div>
        <h1 className="font-serif text-H text-text-primary leading-tight mt-1">The Journal</h1>
        <p className="text-data text-text-secondary mt-1 max-w-[60ch]">
          Every closed trade, the thesis you typed at execution, and whether the variable you cited actually moved.
        </p>
      </header>

      <div className="card p-4 space-y-3">
        <div className="text-text-secondary text-micro uppercase tracking-wider">My trading notes</div>
        <div className="space-y-2">
          <textarea
            value={newEntry}
            onChange={e => setNewEntry(e.target.value)}
            placeholder="What you saw. What you did. What it cost."
            className="w-full bg-bg-secondary border border-border rounded-lg p-3 text-data text-xs focus:outline-none focus:border-gold mono resize-none h-20"
            onKeyDown={e => { if (e.key === 'Enter' && e.metaKey) saveEntry() }}
          />
          <div className="flex justify-between items-center gap-2">
            <span className="text-micro text-text-secondary mono">
              Day {state.dayIndex}<span className="hidden md:inline"> · ⌘↵ to save</span>
            </span>
            <button
              onClick={saveEntry}
              disabled={!newEntry.trim()}
              className="text-data min-h-[44px] px-4 rounded-lg border border-gold/40 text-gold hover:bg-gold/10 disabled:opacity-40 transition-all"
            >
              Save note
            </button>
          </div>
        </div>
        {playerEntries.length > 0 && (
          <div className="space-y-1 pt-2 border-t border-border">
            {playerEntries.slice(0, 10).map(e => (
              <div key={e.id} className="group flex gap-2 items-center">
                <span className="text-micro text-gold mono flex-none">D{e.day}</span>
                <span className="text-data text-text-secondary leading-relaxed flex-1 py-1">{e.text}</span>
                <button
                  onClick={() => deleteEntry(e.id)}
                  aria-label="Delete note"
                  className="flex-none w-11 h-11 flex items-center justify-center rounded-lg text-text-secondary/60 hover:text-loss hover:bg-loss/10 transition-colors md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100"
                >✕</button>
              </div>
            ))}
          </div>
        )}
      </div>

      <AutoDailyNarrative state={state} />

      <div className="card p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-data">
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
                <tr><td colSpan="8" className="p-4 text-center text-text-secondary">No closed trades yet. The book writes itself once you do.</td></tr>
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
      </div>

      <LossBook state={state} />

      <div className="card p-4">
        <div className="text-text-secondary text-micro uppercase tracking-wider">Narrative log</div>
        <div className="mt-2 max-h-[40vh] overflow-auto space-y-1">
          {state.journal.slice().reverse().map((j, i) => (
            <div key={i} className="text-data flex gap-2">
              <span className="mono text-gold w-12 flex-none">D{j.day}</span>
              <span className={j.kind === 'open' ? 'text-profit' : j.kind === 'close' ? 'text-loss' : 'text-text-primary'}>{j.text}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="card p-4">
        <div className="text-text-secondary text-micro uppercase tracking-wider mb-2">Pattern read</div>
        <JournalInsights state={state} />
      </div>
    </div>
  )
}
