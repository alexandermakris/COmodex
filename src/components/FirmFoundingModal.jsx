// Firm founding modal — three-stage full-screen experience.
// Stages: pitch → configure → confirm

import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { FIRM_FOCUSES, canFoundFirm, startingAUM } from '../engine/firmFounding.js'
import { fmtUSD } from '../utils/format.js'
import { totalEquity } from '../state/store.jsx'

// ---- Eligibility row component ----

function EligRow({ label, met, detail }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-border last:border-0">
      <div className="text-data text-text-secondary">{label}</div>
      <div className="flex items-center gap-2">
        <span className="text-data text-text-primary mono">{detail}</span>
        <span className={met ? 'text-profit' : 'text-loss'}>{met ? '✓' : '✗'}</span>
      </div>
    </div>
  )
}

// ---- Focus card ----

function FocusCard({ focus, selected, onSelect }) {
  return (
    <button
      onClick={() => onSelect(focus.id)}
      className={`card p-4 text-left transition-all w-full ${
        selected
          ? 'border-gold bg-gold/5'
          : 'hover:border-gold/50 hover:bg-bg-secondary'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="text-data font-semibold text-text-primary">{focus.label}</div>
        {selected && <span className="text-gold text-micro mt-0.5">✓</span>}
      </div>
      <div className="text-micro text-text-secondary mt-1 leading-relaxed">{focus.desc}</div>
      <div className="mt-2 flex flex-wrap gap-1">
        {focus.commodities.map(c => (
          <span key={c} className="chip border-gold/30 text-gold/70 text-micro">{c}</span>
        ))}
      </div>
    </button>
  )
}

// ---- Stage 1: Pitch ----

function StagePitch({ state, onNext, onClose }) {
  const equity     = (() => { try { return totalEquity(state) } catch { return state?.cash ?? 0 } })()
  const social     = state?.socialCapital ?? 0
  const days       = state?.daysPlayed ?? 0

  const rankOk   = state?.rank === 'vp' || state?.rank === 'partner'
  const socialOk = social >= 70
  const daysOk   = days >= 400
  const eligible = rankOk && socialOk && daysOk && !state?.foundedFirm

  return (
    <motion.div
      key="pitch"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      className="w-full max-w-2xl space-y-6"
    >
      {/* Headline */}
      <div className="space-y-3">
        <div className="text-micro text-gold uppercase tracking-widest">A new chapter</div>
        <div className="text-cinema font-semibold text-text-primary leading-tight">
          The next step isn't another desk.
        </div>
        <div className="text-data text-text-secondary leading-relaxed max-w-lg">
          You have the book, the relationships, and the reputation. The question is whether you
          want to build something of your own.
        </div>
      </div>

      {/* Eligibility */}
      <div className="card p-4">
        <div className="text-micro text-text-secondary uppercase tracking-wider mb-3">Eligibility</div>
        <EligRow label="Rank" met={rankOk} detail={state?.rank ?? '—'} />
        <EligRow label="Social capital" met={socialOk} detail={`${social} / 70 required`} />
        <EligRow label="Career days" met={daysOk} detail={`${days} / 400 required`} />
        {state?.foundedFirm && (
          <div className="text-data text-loss mt-3">You have already founded a firm.</div>
        )}
      </div>

      {/* What founding unlocks */}
      <div className="card p-4 border-gold/30 bg-gold/5">
        <div className="text-micro text-gold uppercase tracking-wider mb-3">What this unlocks</div>
        <ul className="space-y-2 text-data text-text-secondary">
          <li className="flex gap-2"><span className="text-gold">—</span> Your own mandate — trade without a firm's risk constraints</li>
          <li className="flex gap-2"><span className="text-gold">—</span> Hire junior traders and grow your team</li>
          <li className="flex gap-2"><span className="text-gold">—</span> Define your firm's focus and edge</li>
          <li className="flex gap-2"><span className="text-gold">—</span> Starting AUM of approximately {fmtUSD(startingAUM(state), { decimals: 0 })}</li>
        </ul>
      </div>

      {/* Actions */}
      <div className="flex flex-col sm:flex-row gap-3">
        <button
          onClick={onNext}
          disabled={!eligible}
          className={`flex-1 py-3 rounded-lg font-semibold text-body transition-all ${
            eligible
              ? 'bg-gold text-bg-primary hover:brightness-110'
              : 'bg-bg-secondary text-text-secondary border border-border cursor-not-allowed opacity-50'
          }`}
        >
          Found your own firm →
        </button>
        <button onClick={onClose} className="btn py-3 flex-shrink-0">
          Not yet
        </button>
      </div>
    </motion.div>
  )
}

// ---- Stage 2: Configure ----

function StageConfigure({ state, onNext }) {
  const [firmName, setFirmName]     = useState('')
  const [focusId, setFocusId]       = useState(null)
  const [teamSize, setTeamSize]     = useState(1)

  const baseAUM = startingAUM(state)
  const teamCost = (teamSize - 1) * 0.20
  const effectiveAUM = Math.round(baseAUM * (1 - teamCost) / 10000) * 10000

  const canProceed = firmName.trim().length >= 2 && focusId !== null

  return (
    <motion.div
      key="configure"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      className="w-full max-w-2xl space-y-6"
    >
      <div>
        <div className="text-micro text-gold uppercase tracking-widest mb-1">Set up your firm</div>
        <div className="text-h font-semibold text-text-primary">What are you building?</div>
      </div>

      {/* Firm name */}
      <div className="space-y-2">
        <label className="text-micro text-text-secondary uppercase tracking-wider">Firm name</label>
        <input
          type="text"
          value={firmName}
          onChange={e => setFirmName(e.target.value)}
          placeholder="e.g. Meridian Capital, Ashford Trading…"
          maxLength={40}
          className="w-full bg-bg-secondary border border-border rounded-lg px-4 py-3 text-data text-text-primary placeholder:text-text-secondary focus:border-gold focus:outline-none transition-colors"
        />
      </div>

      {/* Focus selector */}
      <div className="space-y-2">
        <div className="text-micro text-text-secondary uppercase tracking-wider">Firm focus</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {FIRM_FOCUSES.map(f => (
            <FocusCard
              key={f.id}
              focus={f}
              selected={focusId === f.id}
              onSelect={setFocusId}
            />
          ))}
        </div>
      </div>

      {/* Team size */}
      <div className="card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="text-micro text-text-secondary uppercase tracking-wider">Team size</div>
          <div className="mono text-data text-text-primary">{teamSize} person{teamSize !== 1 ? 's' : ''}</div>
        </div>
        <input
          type="range"
          min={1}
          max={3}
          step={1}
          value={teamSize}
          onChange={e => setTeamSize(Number(e.target.value))}
          className="w-full accent-[#C8A84B]"
        />
        <div className="flex justify-between text-micro text-text-secondary">
          <span>Just you</span>
          <span>2 traders</span>
          <span>3 traders</span>
        </div>
        {teamSize > 1 && (
          <div className="text-micro text-text-secondary">
            Each extra person reduces starting AUM by 20%.
          </div>
        )}

        {/* Starting AUM */}
        <div className="flex items-center justify-between pt-2 border-t border-border">
          <div className="text-data text-text-secondary">Starting AUM</div>
          <div className="mono text-h font-semibold text-gold">{fmtUSD(effectiveAUM, { decimals: 0 })}</div>
        </div>
      </div>

      <button
        onClick={() => canProceed && onNext({ firmName: firmName.trim(), focusId, teamSize, effectiveAUM })}
        disabled={!canProceed}
        className={`w-full py-3 rounded-lg font-semibold text-body transition-all ${
          canProceed
            ? 'bg-gold text-bg-primary hover:brightness-110'
            : 'bg-bg-secondary text-text-secondary border border-border cursor-not-allowed opacity-50'
        }`}
      >
        Continue →
      </button>
    </motion.div>
  )
}

// ---- Stage 3: Confirm ----

function StageConfirm({ state, config, onConfirm, onBack }) {
  const [armed, setArmed]     = useState(false)
  const [ready, setReady]     = useState(false)
  const focus = FIRM_FOCUSES.find(f => f.id === config.focusId)

  useEffect(() => {
    const t = setTimeout(() => setArmed(true), 1500)
    return () => clearTimeout(t)
  }, [])

  return (
    <motion.div
      key="confirm"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      className="w-full max-w-xl space-y-6"
    >
      <div>
        <div className="text-micro text-gold uppercase tracking-widest mb-1">Final step</div>
        <div className="text-h font-semibold text-text-primary">Register the firm</div>
        <div className="text-data text-text-secondary mt-1">
          This is permanent. Review your choices below.
        </div>
      </div>

      {/* Summary card */}
      <div className="card p-5 border-gold/40 bg-gold/5 space-y-4">
        <div className="text-cinema font-semibold text-gold tracking-tight">
          {config.firmName}
        </div>
        <div className="grid grid-cols-2 gap-3 text-data">
          <ConfirmRow label="Focus" value={focus?.label ?? '—'} />
          <ConfirmRow label="Team size" value={`${config.teamSize} person${config.teamSize !== 1 ? 's' : ''}`} />
          <ConfirmRow label="Starting AUM" value={fmtUSD(config.effectiveAUM, { decimals: 0 })} colour="text-gold" />
          <ConfirmRow label="Edge" value={focus?.bonus ?? '—'} colour="text-gold/70" />
        </div>
        {focus && (
          <div className="border-t border-gold/20 pt-3 text-micro text-text-secondary">
            Focus commodities: {focus.commodities.join(', ')}
          </div>
        )}
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <button onClick={onBack} className="btn py-3 flex-shrink-0">
          ← Back
        </button>
        <motion.button
          animate={armed ? { opacity: 1 } : { opacity: 0.4 }}
          onClick={() => armed && onConfirm()}
          disabled={!armed}
          className={`flex-1 py-3 rounded-lg font-semibold text-body transition-all ${
            armed
              ? 'bg-gold text-bg-primary hover:brightness-110 cursor-pointer'
              : 'bg-gold/40 text-bg-primary cursor-not-allowed'
          }`}
        >
          {armed ? 'Register the firm →' : 'Preparing…'}
        </motion.button>
      </div>
    </motion.div>
  )
}

function ConfirmRow({ label, value, colour }) {
  return (
    <div className="bg-bg-secondary rounded-lg p-3 border border-border">
      <div className="text-micro text-text-secondary uppercase">{label}</div>
      <div className={`mono text-data mt-0.5 ${colour || 'text-text-primary'}`}>{value}</div>
    </div>
  )
}

// ---- Root modal ----

export default function FirmFoundingModal({ onClose }) {
  const { state, dispatch } = useStore()
  const [stage, setStage]   = useState('pitch')
  const [config, setConfig] = useState(null)

  const handleConfigure = (cfg) => {
    setConfig(cfg)
    setStage('confirm')
  }

  const handleFoundFirm = () => {
    dispatch({
      type: 'FOUND_FIRM',
      name: config.firmName,
      focus: config.focusId,
      aum: config.effectiveAUM,
      teamSize: config.teamSize,
    })
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center px-4 overflow-y-auto py-8">
      <AnimatePresence mode="wait">
        {stage === 'pitch' && (
          <StagePitch
            key="pitch"
            state={state}
            onNext={() => setStage('configure')}
            onClose={onClose}
          />
        )}
        {stage === 'configure' && (
          <StageConfigure
            key="configure"
            state={state}
            onNext={handleConfigure}
          />
        )}
        {stage === 'confirm' && config && (
          <StageConfirm
            key="confirm"
            state={state}
            config={config}
            onConfirm={handleFoundFirm}
            onBack={() => setStage('configure')}
          />
        )}
      </AnimatePresence>
    </div>
  )
}
