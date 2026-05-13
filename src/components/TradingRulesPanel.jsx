import { useState } from 'react'
import { useStore } from '../state/store.jsx'

const CATEGORY_META = {
  position: { label: 'Position Sizing', color: '#63B3ED' },
  hold:     { label: 'Hold Time',       color: '#68D391' },
  risk:     { label: 'Risk Limits',     color: '#FC8181' },
  other:    { label: 'Other',           color: '#A0AEC0' },
}

const CATEGORY_KEYS = ['position', 'hold', 'risk', 'other']

const COMPLIANCE_GREEN = '#68D391'
const COMPLIANCE_RED   = '#FC8181'
const COMPLIANCE_GRAY  = '#4A5568'

function ComplianceSquares({ ruleId, violations, dayIndex }) {
  const squares = []
  for (let i = 6; i >= 0; i--) {
    const d = dayIndex - i
    if (d < 0) {
      squares.push({ key: i, color: COMPLIANCE_GRAY })
    } else {
      const violated = (violations || []).some(v => v.ruleId === ruleId && v.dayIndex === d)
      squares.push({ key: i, color: violated ? COMPLIANCE_RED : COMPLIANCE_GREEN })
    }
  }
  return (
    <div className="flex gap-0.5 items-center">
      {squares.map(s => (
        <div
          key={s.key}
          className="w-2.5 h-2.5 rounded-sm flex-shrink-0"
          style={{ backgroundColor: s.color }}
        />
      ))}
    </div>
  )
}

function CategoryPill({ category }) {
  const meta = CATEGORY_META[category] || CATEGORY_META.other
  return (
    <span
      className="text-xs font-semibold px-2 py-0.5 rounded-full"
      style={{ backgroundColor: meta.color + '22', color: meta.color }}
    >
      {meta.label}
    </span>
  )
}

export default function TradingRulesPanel() {
  const { state, dispatch } = useStore()

  const rules      = state.tradingRules    || []
  const violations = state.ruleViolations  || []
  const streak     = state.ruleStreak      || 0
  const dayIndex   = state.dayIndex        || 0

  const [addingRule, setAddingRule]   = useState(false)
  const [draftText, setDraftText]     = useState('')
  const [draftCategory, setDraftCategory] = useState('position')

  const recentViolations = violations.filter(v => v.dayIndex >= dayIndex - 7)

  function handleSubmit() {
    const trimmed = draftText.trim()
    if (!trimmed) return
    dispatch({
      type: 'ADD_TRADING_RULE',
      text: trimmed,
      category: draftCategory,
      dayIndex,
    })
    setDraftText('')
    setDraftCategory('position')
    setAddingRule(false)
  }

  function handleCancel() {
    setDraftText('')
    setDraftCategory('position')
    setAddingRule(false)
  }

  return (
    <div className="rounded-xl bg-bg-secondary border border-border p-4 flex flex-col gap-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-text-primary font-semibold text-sm">My Trading Rules</span>
          {streak >= 3 && (
            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-orange-500/20 text-orange-300">
              🔥 {streak}-day streak
            </span>
          )}
        </div>
        {rules.length < 3 && !addingRule && (
          <button
            onClick={() => setAddingRule(true)}
            className="text-xs px-2.5 py-1 rounded-lg bg-accent/20 text-accent hover:bg-accent/30 transition-colors"
          >
            + Add rule
          </button>
        )}
      </div>

      {/* Empty state */}
      {rules.length === 0 && !addingRule && (
        <div className="flex flex-col items-center gap-2 py-4 text-center">
          <span className="text-text-muted text-xs leading-relaxed max-w-xs">
            Write your personal trading rules — the game will track if you follow them.
          </span>
          <button
            onClick={() => setAddingRule(true)}
            className="mt-1 text-xs px-3 py-1.5 rounded-lg bg-accent/20 text-accent hover:bg-accent/30 transition-colors"
          >
            + Add Rule
          </button>
        </div>
      )}

      {/* Rules list */}
      {rules.length > 0 && (
        <div className="flex flex-col gap-2">
          {rules.map(rule => (
            <div
              key={rule.id}
              className="rounded-lg bg-bg-tertiary border border-border px-3 py-2.5 flex flex-col gap-1.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-col gap-1 flex-1 min-w-0">
                  <CategoryPill category={rule.category} />
                  <p className="text-text-primary text-xs leading-relaxed mt-0.5">{rule.text}</p>
                </div>
                <button
                  onClick={() => dispatch({ type: 'DELETE_TRADING_RULE', id: rule.id })}
                  className="text-text-muted hover:text-loss transition-colors text-sm flex-shrink-0 leading-none mt-0.5"
                  title="Delete rule"
                >
                  ×
                </button>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-text-muted text-[10px]">Last 7 days</span>
                <ComplianceSquares
                  ruleId={rule.id}
                  violations={violations}
                  dayIndex={dayIndex}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add rule form */}
      {addingRule && (
        <div className="rounded-lg bg-bg-tertiary border border-border p-3 flex flex-col gap-3">
          <span className="text-text-primary text-xs font-semibold">New rule</span>

          {/* Category selector */}
          <div className="flex flex-wrap gap-1.5">
            {CATEGORY_KEYS.map(cat => {
              const meta = CATEGORY_META[cat]
              const active = draftCategory === cat
              return (
                <button
                  key={cat}
                  onClick={() => setDraftCategory(cat)}
                  className="text-xs px-2.5 py-1 rounded-full border transition-all"
                  style={{
                    borderColor: active ? meta.color : '#4A5568',
                    backgroundColor: active ? meta.color + '22' : 'transparent',
                    color: active ? meta.color : '#A0AEC0',
                  }}
                >
                  {meta.label}
                </button>
              )
            })}
          </div>

          {/* Textarea */}
          <textarea
            className="w-full bg-bg-secondary border border-border rounded-lg px-3 py-2 text-text-primary text-xs resize-none focus:outline-none focus:border-accent placeholder:text-text-muted"
            rows={3}
            placeholder="e.g. Never add to a losing position"
            value={draftText}
            onChange={e => setDraftText(e.target.value)}
          />

          {/* Actions */}
          <div className="flex gap-2 justify-end">
            <button
              onClick={handleCancel}
              className="text-xs px-3 py-1.5 rounded-lg bg-bg-secondary text-text-muted hover:text-text-primary transition-colors border border-border"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={!draftText.trim()}
              className="text-xs px-3 py-1.5 rounded-lg bg-accent/20 text-accent hover:bg-accent/30 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Save rule
            </button>
          </div>
        </div>
      )}

      {/* Recent violations */}
      {recentViolations.length > 0 && (
        <div className="flex flex-col gap-1.5 border-t border-border pt-3">
          <span className="text-text-muted text-xs font-semibold">📋 Recent violations</span>
          <ul className="flex flex-col gap-1">
            {recentViolations.slice(-5).map((v, i) => (
              <li key={i} className="text-xs text-loss leading-relaxed">
                Day {v.dayIndex}: {v.text}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
