// AboutSociety — a small "Who we are" panel surfacing the Exeter CTS
// identity. Rendered as a dismissible overlay from the AuthScreen footer.

import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  gold, surface, text as ink, type as type_,
} from '../../styles/tokens.js'

export default function AboutSociety({ open, onClose }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center px-5"
          style={{ background: 'rgba(5,8,15,0.72)' }}
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[440px] rounded-xl p-7"
            style={{
              background: surface.raised,
              border: `1px solid ${surface.borderHi}`,
              boxShadow: '0 24px 60px -24px rgba(0,0,0,0.6), 0 1px 0 0 rgba(255,255,255,0.02) inset',
            }}
          >
            <div
              className="mb-2"
              style={{
                color: gold.warm,
                fontFamily: type_.mono,
                fontSize: 10,
                letterSpacing: '0.28em',
                textTransform: 'uppercase',
              }}
            >
              Who we are
            </div>
            <div
              className="mb-4"
              style={{ color: ink.hi, fontFamily: type_.serif, fontSize: 24, lineHeight: 1.15 }}
            >
              Exeter Commodity Trading Society
            </div>
            <p style={{ color: ink.body, fontSize: 14, lineHeight: 1.6 }}>
              We are a student-run society at the University of Exeter. COmodex
              is our commodity trading simulation — built for our members and
              the leagues they play. Every market, every leaderboard, every
              season exists to sharpen the desk before the real one.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 px-4 py-2 rounded-md transition-colors"
              style={{
                background: gold.base,
                color: surface.deep,
                fontFamily: type_.mono,
                fontSize: 12,
                fontWeight: 500,
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = gold.warm)}
              onMouseLeave={(e) => (e.currentTarget.style.background = gold.base)}
            >
              Close
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
