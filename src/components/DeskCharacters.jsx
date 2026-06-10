// DeskCharacters sidebar widget.
// Shows the named NPCs in the player's current city with
// relationship indicators and flavour text.

import React, { useState } from 'react'
import { useStore } from '../state/store.jsx'
import { cityCharacters, characterRelationship } from '../data/characters.js'

const ROLE_TAG = {
  colleague:  'COL',
  desk_rival: 'RIV',
  mentor:     'MEN',
  client:     'CLI',
  admin:      'ADM'
}

const ROLE_LABEL = {
  colleague:  'Colleague',
  desk_rival: 'Rival',
  mentor:     'Mentor',
  client:     'Client',
  admin:      'Admin'
}

function relBar(val) {
  // val from -10 to 10, render as a small coloured indicator
  const norm = (val + 10) / 20 // 0..1
  const colour = val > 3 ? '#48BB78' : val < -3 ? '#FC8181' : '#A0AEC0'
  return { width: `${Math.max(8, norm * 100)}%`, background: colour }
}

export default function DeskCharacters({ compact = false }) {
  const { state } = useStore()
  const [expanded, setExpanded] = useState(null)
  const chars = cityCharacters(state.cityId)

  if (!chars || chars.length === 0) return null

  return (
    <div className="card p-4">
      <div className="text-text-secondary text-micro uppercase tracking-wider mb-2">
        The Desk
      </div>
      <div className="space-y-1">
        {chars.map(c => {
          const rel = characterRelationship(state, c.id)
          const isOpen = expanded === c.id
          return (
            <div key={c.id}>
              <button
                onClick={() => setExpanded(isOpen ? null : c.id)}
                className="w-full flex items-center gap-2 px-2 py-1.5 rounded hover:bg-bg-primary transition-colors text-left"
              >
                <span className="text-micro mono font-semibold text-text-secondary w-8 shrink-0 text-center">{ROLE_TAG[c.role] || 'COL'}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-data truncate">{c.name}</div>
                  {!compact && (
                    <div className="text-micro text-text-secondary truncate">{c.title}</div>
                  )}
                </div>
                <div className="w-12">
                  <div className="h-1 rounded-full bg-bg-primary overflow-hidden">
                    <div className="h-full rounded-full transition-all" style={relBar(rel)} />
                  </div>
                </div>
              </button>
              {isOpen && (
                <div className="px-2 pb-2 ml-7 text-micro text-text-secondary leading-relaxed border-l border-border">
                  <div className="text-text-primary italic mb-1">"{c.greeting}"</div>
                  <div>{c.flavour}</div>
                  <div className="mt-1 mono text-micro">
                    <span className="uppercase tracking-wider text-text-secondary">{ROLE_LABEL[c.role]}</span>
                    <span className="mx-1">·</span>
                    <span className={rel > 0 ? 'text-profit' : rel < 0 ? 'text-loss' : 'text-text-secondary'}>
                      {rel > 0 ? '+' : ''}{rel} relationship
                    </span>
                  </div>
                  {(state.characterMemory?.[c.id] || []).length > 0 && (
                    <div className="mt-1 space-y-0.5">
                      {(state.characterMemory[c.id]).slice(-3).map((m, i) => (
                        <div key={i} className="text-micro text-text-secondary">• {m.text}</div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
