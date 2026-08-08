// RecordHub.jsx — the Record route switchboard: Book / Portfolio (11) is
// the landing; the legacy StatsPage remains the deep statistics view.

import React, { useState } from 'react'
import BookPortfolio from './BookPortfolio.jsx'
import StatsPage from './StatsPage.jsx'
import TradeArchive from './TradeArchive.jsx'

export default function RecordHub({ onNav, view0 = 'book' }) {
  const [view, setView] = useState(view0)

  if (view === 'stats') {
    return (
      <div>
        <button onClick={() => setView('book')}
          className="text-[13px] px-4 pt-3" style={{ color: '#A6A5A9' }}>
          ← Book / portfolio
        </button>
        <StatsPage />
      </div>
    )
  }

  if (view === 'archive') {
    return <TradeArchive onOpenBook={() => setView('book')} onNav={onNav} />
  }

  return <BookPortfolio onOpenStats={() => setView('stats')} onOpenArchive={() => setView('archive')} onNav={onNav} />
}
