import { useState } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { GLOSSARY_MATCHERS } from '../data/glossary.js'

// A single regex of every known term/alias, longest first so multi-word
// phrases win. Lookarounds (not \b) so hyphenated terms like "stop-loss"
// and symbols like "P&L" match cleanly without splitting on punctuation.
const ESCAPED = GLOSSARY_MATCHERS.map(m => m.phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
const TERM_RE = ESCAPED.length ? new RegExp(`(?<![\\w&-])(${ESCAPED.join('|')})(?![\\w&-])`, 'gi') : null
const LOOKUP = new Map(GLOSSARY_MATCHERS.map(m => [m.phrase.toLowerCase(), m.entry]))

// Wraps a plain string, turning recognised jargon into tappable terms that
// reveal a plain-English definition. Non-string children pass through
// untouched, so it is always safe to drop in.
export default function GlossaryText({ children, className }) {
  const [active, setActive] = useState(null)

  if (typeof children !== 'string' || !TERM_RE) {
    return <span className={className}>{children}</span>
  }

  const parts = []
  let last = 0
  let key = 0
  let m
  TERM_RE.lastIndex = 0
  while ((m = TERM_RE.exec(children)) !== null) {
    const start = m.index
    const phrase = m[0]
    const entry = LOOKUP.get(phrase.toLowerCase())
    if (start > last) parts.push(children.slice(last, start))
    if (entry) {
      parts.push(
        <button
          key={`term-${key++}`}
          type="button"
          onClick={e => { e.stopPropagation(); setActive(entry) }}
          className="underline decoration-dotted decoration-gold/50 underline-offset-2 hover:text-gold transition-colors"
        >
          {phrase}
        </button>
      )
    } else {
      parts.push(phrase)
    }
    last = start + phrase.length
  }
  if (last < children.length) parts.push(children.slice(last))

  return (
    <span className={className}>
      {parts}
      {createPortal(
        <AnimatePresence>
          {active && (
            <>
              <motion.div
                key="def-scrim"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                onClick={() => setActive(null)}
                className="fixed inset-0 z-[199] bg-black/20"
              />
              <motion.div
                key="def-sheet"
                initial={{ y: 64, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 64, opacity: 0 }}
                transition={{ type: 'spring', damping: 30, stiffness: 320 }}
                className="fixed inset-x-0 bottom-0 z-[200] flex justify-center px-3 pb-3 pointer-events-none"
              >
                <div className="pointer-events-auto w-full max-w-md rounded-2xl border border-gold/40 bg-bg-card shadow-card p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="text-[9px] uppercase tracking-wider text-gold/70 mono">Definition</span>
                      <span className="text-sm font-semibold text-gold">{active.term}</span>
                    </div>
                    <button
                      onClick={() => setActive(null)}
                      className="text-text-secondary hover:text-text-primary text-xl leading-none -mt-1"
                      aria-label="Close definition"
                    >
                      ×
                    </button>
                  </div>
                  <p className="mt-2 text-xs text-text-secondary leading-relaxed">{active.definition}</p>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>,
        document.body
      )}
    </span>
  )
}
