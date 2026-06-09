// HireRoster — modal showing 5 trader candidates the player can hire.
// Each candidate is a full trader profile with avatar, tier, skill, salary,
// contribution preview and a hire button. Roster persists in firm state
// so the same candidates appear if you close and reopen.

import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  hireFee,
  fmtCash,
  REFRESH_FEE,
  officeCapacity,
} from '../../engine/firmEngine.js'
import { officeByKey, SPECIALIZATION_BONUS } from '../../data/officeCatalog.js'
import CharacterAvatar from '../../components/shared/CharacterAvatar.jsx'

export default function HireRoster({ state, targetOfficeKey, onHire, onRefresh, onClose }) {
  const cash = state.cash
  const capacities = officeCapacity(state)
  const totalFree = capacities.reduce((s, c) => s + c.free, 0)
  const totalSlots = capacities.reduce((s, c) => s + c.slots, 0)
  const used = (state.traders || []).length
  const canRefresh = cash >= REFRESH_FEE

  // Per-candidate selected office (defaults to targetOfficeKey or first free)
  const initialOfficeFor = (cand) => {
    if (targetOfficeKey) {
      const c = capacities.find(x => x.officeKey === targetOfficeKey)
      if (c && c.free > 0) return targetOfficeKey
    }
    const open = capacities.find(c => c.free > 0)
    return open ? open.officeKey : null
  }
  const [selections, setSelections] = useState({})

  const officeFor = (cand) => selections[cand.id] || initialOfficeFor(cand)
  const setOfficeFor = (candId, key) => setSelections(s => ({ ...s, [candId]: key }))

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-[#F5EEDC]/95 backdrop-blur-md overflow-y-auto"
    >
      <div className="max-w-2xl mx-auto px-4 py-6 pb-24">
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div>
            <div className="text-[10px] tracking-[0.4em] text-[#A07D18]/70 uppercase">
              Hire
            </div>
            <h2
              className="text-2xl"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              Available talent
            </h2>
          </div>
          <button
            onClick={onClose}
            className="text-[#586A5B] hover:text-[#17271B] text-sm"
          >
            Close ✕
          </button>
        </div>

        {/* Status strip */}
        <div className="grid grid-cols-3 gap-2 mb-5">
          <Stat label="Cash" value={fmtCash(cash, { decimals: 0 })} highlight={cash >= 0} />
          <Stat label="Slots" value={`${used}/${totalSlots}`} />
          <Stat label="Open" value={String(totalFree)} bad={totalFree === 0} />
        </div>

        {/* Refresh button */}
        <div className="flex items-center justify-between mb-4">
          <div className="text-[11px] text-[#7B8B7C]">
            New traders rotate in once you refresh.
          </div>
          <button
            onClick={onRefresh}
            disabled={!canRefresh}
            className={`text-[11px] px-3 py-1.5 rounded-md border transition ${
              canRefresh
                ? 'border-[#D9CDAC] hover:border-[#A07D18]/60 text-[#586A5B] hover:text-[#A07D18]'
                : 'border-[#1a1f2e] text-[#4a5568] cursor-not-allowed'
            }`}
          >
            ↻ Refresh roster · {fmtCash(REFRESH_FEE, { decimals: 0 })}
          </button>
        </div>

        {/* Candidate list */}
        <div className="space-y-3">
          {(state.hireRoster || []).length === 0 && (
            <div className="text-center text-[#7B8B7C] text-sm py-8">
              No candidates right now. Refresh to roll a new list.
            </div>
          )}
          <AnimatePresence>
            {(state.hireRoster || []).map(c => {
              const fee = hireFee(c)
              const perSec = +(Math.pow(c.skill, 1.6) * 0.55).toFixed(2)
              const chosenOffice = officeFor(c)
              const officeCap = capacities.find(x => x.officeKey === chosenOffice)
              const officeFree = officeCap ? officeCap.free > 0 : false
              const canHire = cash >= fee && officeFree
              const reason = !officeFree ? 'No slot in this desk'
                : (cash < fee ? 'Insufficient cash' : null)
              return (
                <CandidateCard
                  key={c.id}
                  candidate={c}
                  fee={fee}
                  perSec={perSec}
                  canHire={canHire}
                  reason={reason}
                  capacities={capacities}
                  chosenOffice={chosenOffice}
                  onChangeOffice={(k) => setOfficeFor(c.id, k)}
                  onHire={() => onHire(c.id, chosenOffice)}
                />
              )
            })}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  )
}

function Stat({ label, value, highlight, bad }) {
  const colour = bad ? 'text-[#FC8181]' : highlight ? 'text-[#A07D18]' : 'text-[#17271B]'
  return (
    <div className="bg-[#FCF8EE] border border-[#D9CDAC] rounded-xl px-3 py-2">
      <div className="text-[9px] text-[#7B8B7C] uppercase tracking-widest">{label}</div>
      <div className={`font-mono text-sm mt-0.5 ${colour}`}>{value}</div>
    </div>
  )
}

function CandidateCard({ candidate: c, fee, perSec, canHire, reason, onHire, capacities = [], chosenOffice, onChangeOffice }) {
  const [a, b] = [
    Math.pow(c.skill, 1.6) * 0.55 * 0.85,
    Math.pow(c.skill, 1.6) * 0.55 * 1.15,
  ]
  // Spec-match preview: would this candidate get a bonus at the chosen office?
  const targetOfficeCat = chosenOffice ? officeByKey(chosenOffice) : null
  const willMatchSpec = targetOfficeCat && targetOfficeCat.specialization === c.specialization
  const showOfficePicker = capacities.length > 1
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.25 }}
      className="bg-[#FCF8EE] border border-[#D9CDAC] rounded-2xl p-4 flex items-start gap-4 hover:border-[#A07D18]/40 transition-colors"
    >
      {/* Avatar */}
      <div className="flex-shrink-0">
        <CharacterAvatar appearance={c.appearance} style={c.style} size={72} />
      </div>

      {/* Bio */}
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline gap-2 flex-wrap">
          <span
            className="text-base text-[#17271B]"
            style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
          >
            {c.name}
          </span>
          <span
            className="text-[10px] uppercase tracking-widest font-semibold"
            style={{ color: c.tierColor }}
          >
            {c.tierLabel}
          </span>
        </div>
        <div className="text-[11px] text-[#586A5B] mt-0.5">
          {c.specializationEmoji} {c.specializationLabel} · Skill {c.skill.toFixed(1)}
        </div>
        <div className="text-[10px] text-[#7B8B7C] mt-2 leading-snug max-w-xs">
          {/* Per-tier flavour line — pulled from the tier description on the candidate */}
          {c.tierKey === 'junior'   && 'Eager. Mostly does the homework.'}
          {c.tierKey === 'analyst'  && 'Builds the models everyone else uses.'}
          {c.tierKey === 'senior'   && 'Runs their own book. Knows the desk.'}
          {c.tierKey === 'star'     && 'Headlines. Headhunted constantly.'}
          {c.tierKey === 'legend'   && 'Once a generation. Career-defining hire.'}
        </div>

        {/* Office picker — only when more than one desk is open */}
        {showOfficePicker && (
          <div className="mt-3">
            <div className="text-[9px] text-[#7B8B7C] uppercase tracking-widest mb-1">
              Place at
            </div>
            <div className="flex flex-wrap gap-1.5">
              {capacities.map(cap => {
                const cat = officeByKey(cap.officeKey)
                const selected = chosenOffice === cap.officeKey
                const full = cap.free <= 0
                const matches = cat?.specialization === c.specialization
                return (
                  <button
                    key={cap.officeKey}
                    onClick={() => !full && onChangeOffice(cap.officeKey)}
                    disabled={full}
                    className={`flex items-center gap-1 px-2 py-1 rounded-md border text-[10px] transition ${
                      selected
                        ? 'border-[#A07D18] bg-[#A07D18]/10 text-[#A07D18]'
                        : full
                        ? 'border-[#1a1f2e] text-[#4a5568] cursor-not-allowed'
                        : 'border-[#D9CDAC] text-[#586A5B] hover:border-[#A07D18]/50'
                    }`}
                  >
                    <span>{cat?.emoji}</span>
                    <span>{cat?.label}</span>
                    <span className="text-[#4a5568]">{cap.free}/{cap.slots}</span>
                    {matches && (
                      <span className="text-[#A07D18]">⚡</span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* Numbers */}
        <div className="grid grid-cols-3 gap-2 mt-3 text-[10px]">
          <Mini
            label="Earning"
            value={
              willMatchSpec
                ? `+£${(a * 1.3).toFixed(1)}–${(b * 1.3).toFixed(1)}/s`
                : `+£${a.toFixed(1)}–${b.toFixed(1)}/s`
            }
            colour={willMatchSpec ? '#C8A84B' : '#48BB78'}
            tag={willMatchSpec ? '+30%' : null}
          />
          <Mini label="Salary"  value={`${fmtCash(c.salary, { decimals: 0 })}/yr`} colour="#FC8181" />
          <Mini label="Hire fee" value={fmtCash(fee, { decimals: 0 })} colour="#C8A84B" />
        </div>
      </div>

      {/* CTA */}
      <div className="flex-shrink-0 flex flex-col items-end gap-1">
        <button
          onClick={onHire}
          disabled={!canHire}
          className={`text-xs px-4 py-2 rounded-lg font-semibold transition ${
            canHire
              ? 'bg-[#A07D18] text-[#17271B] hover:bg-[#d4b860] active:scale-95'
              : 'bg-[#1a1f2e] text-[#4a5568] cursor-not-allowed'
          }`}
        >
          {canHire ? 'Hire' : 'Locked'}
        </button>
        {!canHire && reason && (
          <div className="text-[9px] text-[#FC8181]/80 max-w-[100px] text-right">{reason}</div>
        )}
      </div>
    </motion.div>
  )
}

function Mini({ label, value, colour, tag }) {
  return (
    <div className="bg-[#F5EEDC] border border-[#1a1f2e] rounded-md px-2 py-1.5 relative">
      <div className="text-[9px] text-[#7B8B7C] uppercase tracking-widest leading-none flex items-center justify-between">
        <span>{label}</span>
        {tag && <span className="text-[#A07D18] font-semibold normal-case tracking-normal">{tag}</span>}
      </div>
      <div className="font-mono mt-1" style={{ color: colour || '#F7FAFC' }}>{value}</div>
    </div>
  )
}
