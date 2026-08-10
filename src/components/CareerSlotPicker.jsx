// CareerSlotPicker.jsx — the "switch save" overlay for Career Hub.
//
// The rebuilt Career Hub (pixel-exact to design/references/01_Career_Hub.png)
// only ever surfaces the single most-recently-played save on its hero — the
// reference has no slot grid. That's fine as the default "continue" path,
// but it left no way to resume an older save, delete one, or start a new
// career while others already exist (the old hub's SlotCard grid did all
// three). This overlay restores that functionality without touching the
// pixel-exact hero: it opens from the Menu Drawer's "Switch save" row.

import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { RefIcon, ref } from './shared/RefKit.jsx'
import { sfx } from '../utils/sound.js'
import { listSlots, deleteSlot, MAX_CAREER_SLOTS } from '../state/store.jsx'

function formatTimeAgo(timestamp) {
  if (!timestamp) return null
  const diff = Date.now() - timestamp
  const mins = Math.floor(diff / 60_000)
  const hours = Math.floor(diff / 3_600_000)
  const days = Math.floor(diff / 86_400_000)
  if (days > 1) return `${days} days ago`
  if (days === 1) return 'Yesterday'
  if (hours >= 1) return hours === 1 ? '1 hour ago' : `${hours} hours ago`
  if (mins >= 1) return mins === 1 ? '1 min ago' : `${mins} mins ago`
  return 'Just now'
}

function SlotCard({ slot, index, onLoad, onNew, onCustomize, onDelete }) {
  const [confirming, setConfirming] = useState(false)

  if (!slot) {
    return (
      <div className="rounded-xl p-4 flex flex-col gap-2.5" style={{ background: 'rgba(255,255,255,0.02)', border: `1px dashed ${ref.border}`, minHeight: 168 }}>
        <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', color: ref.faint }}>SLOT {index + 1} · EMPTY</div>
        <div style={{ flex: 1, fontFamily: ref.serif, fontStyle: 'italic', fontSize: 14, color: '#9B9BA0', lineHeight: 1.5 }}>
          A fresh start. Sign in with a new identity, pick a city, take the desk.
        </div>
        <button onClick={() => { sfx.click(); onNew(index) }}
          style={{ padding: '9px 0', borderRadius: 8, border: `1.5px solid ${ref.gold}`, color: ref.gold, fontFamily: ref.serif, fontSize: 13.5, fontWeight: 500 }}>
          Start a new career
        </button>
        {onCustomize && (
          <button onClick={() => { sfx.click(); onCustomize(index) }} style={{ fontSize: 12, color: ref.faint, textAlign: 'center' }}>
            Customise run →
          </button>
        )}
      </div>
    )
  }

  return (
    <div className="rounded-xl p-4 flex flex-col gap-2 transition-colors" style={{ background: 'rgba(255,255,255,0.03)', border: `1px solid ${ref.border}`, minHeight: 168 }}>
      <div className="flex items-center justify-between">
        <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', color: ref.gold }}>SLOT {index + 1}</span>
        {slot.lastPlayed && <span style={{ fontSize: 11, color: ref.faint }}>{formatTimeAgo(slot.lastPlayed)}</span>}
      </div>
      <div className="truncate" style={{ color: ref.ink, fontFamily: ref.serif, fontSize: 19, fontWeight: 500, lineHeight: 1.15 }}>{slot.name || 'Unnamed trader'}</div>
      <div style={{ fontSize: 12.5, color: '#9B9BA0' }}>{slot.cityId} · <span className="capitalize">{slot.rank}</span></div>
      <div className="flex items-baseline justify-between" style={{ marginTop: 2 }}>
        <span style={{ fontSize: 12, color: ref.faint }}>Day {slot.daysPlayed ?? 0}</span>
        <span style={{ fontSize: 13.5, fontWeight: 600, color: (slot.pnl ?? 0) >= 0 ? '#52BD82' : '#E0564C' }}>
          {(slot.pnl ?? 0) >= 0 ? '+' : '−'}${Math.round(Math.abs(slot.pnl ?? 0)).toLocaleString('en-US')}
        </span>
      </div>
      <div style={{ flex: 1 }} />
      <div className="flex" style={{ gap: 8, marginTop: 8 }}>
        <button onClick={() => { sfx.click(); onLoad(index) }} className="flex-1"
          style={{ padding: '8px 0', borderRadius: 7, border: `1.5px solid ${ref.gold}`, color: ref.gold, fontSize: 13, fontWeight: 500 }}>
          Resume →
        </button>
        <button onClick={() => { sfx.click(); confirming ? (onDelete(index), setConfirming(false)) : setConfirming(true) }}
          onBlur={() => setConfirming(false)}
          style={{ padding: '8px 12px', borderRadius: 7, fontSize: 12, color: confirming ? '#E0564C' : ref.faint, border: `1px solid ${confirming ? '#E0564C' : ref.border}` }}
          title={confirming ? 'Click again to confirm delete' : 'Delete save'}>
          {confirming ? 'Confirm?' : 'Delete'}
        </button>
      </div>
    </div>
  )
}

export default function CareerSlotPicker({ onClose, onLoadSlot, onNewCareer, onCustomCareer }) {
  const [slots, setSlots] = useState(() => listSlots())

  const handleDelete = (i) => {
    deleteSlot(i)
    setSlots(listSlots())
  }

  const filledCount = slots.filter(Boolean).length

  return (
    <AnimatePresence>
      <motion.button initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={onClose} className="fixed inset-0 z-[320]" style={{ background: 'rgba(0,0,0,0.6)', cursor: 'default' }} aria-label="Close" />
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }}
        transition={{ type: 'spring', stiffness: 320, damping: 28 }}
        className="fixed z-[330] overflow-y-auto"
        style={{ left: '50%', top: '50%', transform: 'translate(-50%, -50%)', width: 'min(920px, 92vw)', maxHeight: '86vh', background: ref.bg, border: `1px solid ${ref.border}`, borderRadius: 16, boxShadow: '0 30px 90px rgba(0,0,0,0.6)' }}>
        <div className="flex items-center justify-between" style={{ padding: '22px 28px', borderBottom: `1px solid ${ref.border}` }}>
          <div>
            <div style={{ fontFamily: ref.serif, fontSize: 22, fontWeight: 600, color: ref.ink }}>Your careers</div>
            <div style={{ fontSize: 12.5, color: ref.faint, marginTop: 2 }}>{filledCount} / {MAX_CAREER_SLOTS} saved</div>
          </div>
          <button onClick={() => { sfx.click(); onClose() }} title="Close" style={{ color: '#A6A5A9' }}>
            <RefIcon name="close" size={20} stroke={1.7} />
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3" style={{ gap: 14, padding: 24 }}>
          {slots.map((s, i) => (
            <SlotCard key={i} slot={s} index={i} onLoad={onLoadSlot} onNew={onNewCareer} onCustomize={onCustomCareer} onDelete={handleDelete} />
          ))}
        </div>
      </motion.div>
    </AnimatePresence>
  )
}
