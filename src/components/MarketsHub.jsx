// MarketsHub.jsx — the Markets route switchboard for the reference
// redesign: the Markets Overview (08) is the landing; commodity rows
// open the Commodity Detail (09); its "Prepare trade thesis" opens the
// full-screen ticket (05) for that market; the legacy MarketsPage stays
// reachable as the full desk view (charting + the modal ticket).

import React, { useState } from 'react'
import MarketsOverview from './MarketsOverview.jsx'
import CommodityDetail from './CommodityDetail.jsx'
import TradeThesisExecution from './TradeThesisExecution.jsx'
import MarketsPage from './MarketsPage.jsx'
import PhysicalFlows from './PhysicalFlows.jsx'

export default function MarketsHub({ onNav }) {
  const [view, setView] = useState({ kind: 'overview' })

  if (view.kind === 'desk') {
    return (
      <div>
        <button onClick={() => setView({ kind: 'overview' })}
          className="text-[13px] px-4 pt-3" style={{ color: '#A6A5A9' }}>
          ← Markets overview
        </button>
        <MarketsPage />
      </div>
    )
  }

  if (view.kind === 'flows') {
    return <PhysicalFlows onBack={() => setView({ kind: 'overview' })} onNav={onNav} />
  }

  if (view.kind === 'detail') {
    return (
      <CommodityDetail
        commodityId={view.id}
        onBack={() => setView({ kind: 'overview' })}
        onTrade={(id) => setView({ kind: 'ticket', id })}
        onOpenDesk={() => setView({ kind: 'desk' })}
        onNav={onNav}
      />
    )
  }

  if (view.kind === 'ticket') {
    return (
      <TradeThesisExecution
        commodity={view.id}
        onDone={() => setView({ kind: 'detail', id: view.id })}
        onNav={onNav}
      />
    )
  }

  return (
    <MarketsOverview
      onOpenDetail={(id) => setView({ kind: 'detail', id })}
      onOpenDesk={() => setView({ kind: 'desk' })}
      onOpenFlows={() => setView({ kind: 'flows' })}
      onNav={onNav}
    />
  )
}
