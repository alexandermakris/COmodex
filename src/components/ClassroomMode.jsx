import React, { useState } from 'react'
import { useStore } from '../state/store.jsx'
import { fmtUSD } from '../utils/format.js'

function encodeCareer(state) {
  const summary = {
    n: state.name || 'Trader',
    r: state.rank || 'analyst',
    e: Math.round(state.equity || 10000),
    d: state.daysPlayed || 0,
    t: (state.closedTrades || []).length,
    w: (state.closedTrades || []).filter(t => t.pnl > 0).length,
    c: state.cityId || 'LONDON',
  }
  return btoa(JSON.stringify(summary)).replace(/=/g, '')
}

function decodeCareer(code) {
  try {
    return JSON.parse(atob(code + '=='.slice(0, (4 - code.length % 4) % 4)))
  } catch { return null }
}

function CareerSummaryCard({ data, isYou }) {
  const winRate = data.t > 0 ? Math.round((data.w / data.t) * 100) : 0
  return (
    <div className={`card p-4 space-y-2 ${isYou ? 'border border-gold/40' : ''}`}>
      <div className="flex items-center justify-between">
        <div>
          <div className="text-data font-semibold">{data.n} {isYou && <span className="text-micro text-gold">(you)</span>}</div>
          <div className="text-micro text-text-secondary capitalize">{data.r} · {data.c}</div>
        </div>
        <div className="text-right">
          <div className="text-data font-bold">{fmtUSD(data.e)}</div>
          <div className="text-micro text-text-secondary">Book value</div>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2 text-center text-micro">
        <div><div className="font-semibold">{data.d}</div><div className="text-text-secondary">Days</div></div>
        <div><div className="font-semibold">{data.t}</div><div className="text-text-secondary">Trades</div></div>
        <div><div className="font-semibold" style={{ color: winRate >= 50 ? '#1F7A43' : '#BE3A2B' }}>{winRate}%</div><div className="text-text-secondary">Win rate</div></div>
      </div>
    </div>
  )
}

export default function ClassroomMode() {
  const { state } = useStore()
  const [peers, setPeers] = useState([])
  const [inputCode, setInputCode] = useState('')
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState('')

  const myCode = encodeCareer(state)
  const shareUrl = `${window.location.origin}${window.location.pathname}?compare=${myCode}`

  const copyLink = () => {
    navigator.clipboard.writeText(shareUrl).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  const addPeer = () => {
    const data = decodeCareer(inputCode.trim())
    if (!data) { setError('Invalid code. Ask your classmate to copy their share code.'); return }
    if (peers.some(p => p.n === data.n)) { setError('Already added.'); return }
    setPeers(p => [...p, data])
    setInputCode('')
    setError('')
  }

  const allCards = [{ data: decodeCareer(myCode), isYou: true }, ...peers.map(p => ({ data: p, isYou: false }))]
    .sort((a, b) => b.data.e - a.data.e)

  return (
    <div className="p-4 max-w-2xl mx-auto space-y-6">
      <div>
        <div className="text-text-secondary text-micro uppercase tracking-wider">Classroom</div>
        <div className="text-h font-semibold mt-1">Compare Careers</div>
        <div className="text-data text-text-secondary mt-1">Share your career code with classmates and compare performance side by side.</div>
      </div>

      {/* Share section */}
      <div className="card p-4 space-y-3">
        <div className="text-micro uppercase tracking-wider text-text-secondary">Your Career Code</div>
        <div className="mono text-data bg-bg-secondary p-2 rounded break-all select-all">{myCode}</div>
        <button onClick={copyLink} className="btn-primary text-data w-full">
          {copied ? '✓ Copied!' : 'Copy shareable link'}
        </button>
        <div className="text-micro text-text-secondary">Share this link with classmates. They paste their code below to add their career to your comparison.</div>
      </div>

      {/* Add peer */}
      <div className="card p-4 space-y-3">
        <div className="text-micro uppercase tracking-wider text-text-secondary">Add a Classmate</div>
        <div className="flex gap-2">
          <input
            value={inputCode}
            onChange={e => setInputCode(e.target.value)}
            placeholder="Paste classmate's career code"
            className="input flex-1 text-data"
          />
          <button onClick={addPeer} className="btn text-data flex-none">Add</button>
        </div>
        {error && <div className="text-micro" style={{ color: '#BE3A2B' }}>{error}</div>}
      </div>

      {/* Leaderboard */}
      {allCards.length > 0 && (
        <div className="space-y-3">
          <div className="text-micro uppercase tracking-wider text-text-secondary">Classroom Leaderboard</div>
          {allCards.map((c, i) => (
            <div key={i} className="relative">
              <div className="text-micro text-text-secondary mb-1">#{i + 1}</div>
              <CareerSummaryCard data={c.data} isYou={c.isYou} />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
