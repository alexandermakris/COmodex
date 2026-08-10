// CareerPathHub.jsx — the Career route switchboard: Objectives &
// Promotion Path (12) is the landing; the legacy MeHub remains the
// deep profile view (identity, achievements, analytics, trades).

import React, { useState } from 'react'
import ObjectivesPromotion from './ObjectivesPromotion.jsx'
import MeHub from './MeHub.jsx'
import PeopleDesk from './PeopleDesk.jsx'

export default function CareerPathHub({ onNav, onExit, view0 = 'path' }) {
  const [view, setView] = useState(view0)

  if (view === 'profile') {
    return (
      <div>
        <button onClick={() => setView('path')}
          className="text-[13px] px-4 pt-3" style={{ color: '#A6A5A9' }}>
          ← Objectives & promotion path
        </button>
        <MeHub route="me" onExit={onExit} />
      </div>
    )
  }

  if (view === 'people') {
    return <PeopleDesk onOpenPath={() => setView('path')} onNav={onNav} />
  }

  return <ObjectivesPromotion onOpenProfile={() => setView('profile')} onOpenPeople={() => setView('people')} onNav={onNav} />
}
