import React, { Suspense, useEffect, useMemo, useState } from 'react'

// Generic tabbed shell for Career-mode "hub" destinations. Hosts existing
// full-page components as tabs without modifying them — each tab's `node` is
// the untouched component element, mounted only while active (so lazy chunks
// load on demand). Tabs may declare a `section` to render grouped strips.
export default function CareerTabHub({ tabs, initialKey }) {
  const validKeys = useMemo(() => tabs.map(t => t.key), [tabs])
  const firstKey = tabs[0]?.key
  const resolvedInitial = initialKey && validKeys.includes(initialKey) ? initialKey : firstKey
  const [active, setActive] = useState(resolvedInitial)

  // Re-sync when the caller deep-links to a specific tab (old route key).
  useEffect(() => {
    if (initialKey && validKeys.includes(initialKey)) setActive(initialKey)
  }, [initialKey, validKeys])

  const activeTab = tabs.find(t => t.key === active) || tabs[0]

  // Preserve declared order while grouping by optional section label.
  const groups = useMemo(() => {
    const out = []
    for (const tab of tabs) {
      const label = tab.section || ''
      const last = out[out.length - 1]
      if (last && last.label === label) last.items.push(tab)
      else out.push({ label, items: [tab] })
    }
    return out
  }, [tabs])

  const hasSections = groups.some(g => g.label)

  return (
    <div className="flex flex-col min-h-[60vh]">
      <div className="sticky top-0 z-20 border-b border-border bg-bg-secondary/80 backdrop-blur px-3 py-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          {groups.map((group, gi) => (
            <div key={group.label || gi} className="flex items-center gap-1">
              {hasSections && group.label && (
                <span className="text-[9px] uppercase tracking-wider text-text-secondary/70 pr-1 select-none">
                  {group.label}
                </span>
              )}
              {group.items.map(tab => {
                const isActive = tab.key === active
                return (
                  <button
                    key={tab.key}
                    onClick={() => setActive(tab.key)}
                    className={`px-2.5 py-1 rounded-md text-data whitespace-nowrap transition-colors ${
                      isActive
                        ? 'bg-gold text-bg-primary'
                        : 'text-text-secondary hover:text-text-primary hover:bg-bg-primary'
                    }`}
                  >
                    {tab.icon && <span className="mr-1">{tab.icon}</span>}
                    {tab.label}
                  </button>
                )
              })}
              {hasSections && gi < groups.length - 1 && (
                <span className="text-border pl-1 select-none">·</span>
              )}
            </div>
          ))}
        </div>
      </div>
      <div className="flex-1">
        <Suspense fallback={<div className="p-10 text-center text-text-secondary text-data">Loading…</div>}>
          {activeTab?.node}
        </Suspense>
      </div>
    </div>
  )
}
