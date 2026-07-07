import React, { useState, useMemo } from 'react'
import { GLOSSARY } from '../data/glossary.js'
import { cls } from '../styles/tokens.js'

const CATEGORIES = [
  { key: 'all', label: 'All' },
  { key: 'trading', label: 'Trading' },
  { key: 'macro', label: 'Macro' },
  { key: 'commodities', label: 'Commodities' },
  { key: 'risk', label: 'Risk' },
  { key: 'career', label: 'Career' },
]

const CATEGORY_COLOURS = {
  trading: 'text-gold border-gold',
  macro: 'text-blue-400 border-blue-400',
  commodities: 'text-green-400 border-green-400',
  risk: 'text-red-400 border-red-400',
  career: 'text-purple-400 border-purple-400',
}

export default function GlossaryPanel() {
  const [search, setSearch] = useState('')
  const [activeCategory, setActiveCategory] = useState('all')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return GLOSSARY
      .filter((entry) => {
        const matchCat = activeCategory === 'all' || entry.category === activeCategory
        const matchSearch =
          !q ||
          entry.term.toLowerCase().includes(q) ||
          entry.definition.toLowerCase().includes(q)
        return matchCat && matchSearch
      })
      .sort((a, b) => a.term.localeCompare(b.term))
  }, [search, activeCategory])

  return (
    <div className="flex-1 overflow-y-auto bg-bg-primary px-4 py-6 max-w-4xl mx-auto w-full">
      {/* Header */}
      <div className="mb-6">
        <div className={cls.ceremonialLabel}>Reference</div>
        <h1 className="font-serif text-H text-text-primary leading-tight mt-1">Glossary</h1>
        <p className="text-data text-text-secondary mt-1 max-w-[60ch]">
          The working language of the floor — {GLOSSARY.length} terms across trading,
          macro, commodities, risk, and career.
        </p>
      </div>

      {/* Search bar */}
      <div className="mb-4">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search terms or definitions…"
          className="w-full min-h-[44px] bg-bg-secondary border border-border rounded-lg px-4 py-2.5 text-data text-text-primary placeholder-text-secondary focus:outline-none focus:border-gold transition-colors"
        />
      </div>

      {/* Category tabs */}
      <div className="flex flex-wrap gap-2 mb-4">
        {CATEGORIES.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setActiveCategory(key)}
            className={`min-h-[44px] px-4 rounded-lg text-data border transition-colors ${
              activeCategory === key
                ? 'bg-gold text-bg-primary border-gold font-semibold'
                : 'border-border text-text-secondary hover:text-text-primary hover:border-gold'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Results count */}
      <p className="mono text-micro text-text-secondary mb-4">
        {filtered.length} {filtered.length === 1 ? 'term' : 'terms'}
      </p>

      {/* Terms grid */}
      {filtered.length === 0 ? (
        <div className="card text-center py-12">
          <p className="text-data text-text-secondary">Nothing under that name. The floor may call it something else.</p>
        </div>
      ) : (
        <div className="grid gap-3 grid-cols-1 md:grid-cols-2">
          {filtered.map((entry) => (
            <div key={entry.term} className="card flex flex-col gap-2">
              <div className="flex items-start justify-between gap-2">
                <span className="text-data font-bold text-text-primary leading-tight">
                  {entry.term}
                </span>
                <span
                  className={`chip border text-micro shrink-0 capitalize ${
                    CATEGORY_COLOURS[entry.category] || 'text-text-secondary border-border'
                  }`}
                >
                  {entry.category}
                </span>
              </div>
              <p className="text-micro text-text-secondary leading-relaxed">
                {entry.definition}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
