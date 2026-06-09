// FoundingCinematic — the 3-screen founding flow shown the very first time
// a player opens Tycoon. Also exports the milestone scenes (£1m / £10m /
// £100m / £1bn) that fire later — same letterboxed visual language so the
// founding and growth moments feel like one continuous story.
//
// Flow:
//   1. Pick firm strategy (Global / Macro / Prop / Vol / Family Office)
//   2. Name the firm (with randomiser)
//   3. "Year zero" opening letter from the founder — exportable as PNG
//
// On finish, calls onDone(strategyConfig) so TycoonMode can build the
// firm with the chosen strategy's starting cap and seeded LPs.

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import CharacterAvatar from '../../components/shared/CharacterAvatar.jsx'
import FirmMonogram from './FirmMonogram.jsx'

// ── Strategies ──────────────────────────────────────────────────────────────
// Each strategy seeds: starting cash, starting LP ids (full allocation),
// a default commodity focus, and an event-pool bias used by future
// pool-roll code. Global and Macro are the deep branches; the other three
// share Global's loadout for now per the brief.

export const FIRM_STRATEGIES = [
  {
    key: 'global',
    name: 'Global Commodity House',
    tagline: 'Physical + financial. Multi-commodity. Build the empire.',
    one_liner: 'Start with one polite British LP and a London desk.',
    starting: {
      cash: 1_500_000,
      lpIds: ['whitfield'],
      commodity: 'crude',
      eventBias: 'physical',
    },
    depth: 'deep',
    glyph: '◈',
    accent: '#C8A84B',
  },
  {
    key: 'macro',
    name: 'Macro Hedge Fund',
    tagline: 'Few big bets. Demanding LPs. Win or vanish.',
    one_liner: 'Three opening allocations. Three sets of expectations.',
    starting: {
      cash: 3_000_000,
      lpIds: ['karlsson', 'marlin', 'atlas'],
      commodity: 'crude',
      eventBias: 'macro',
    },
    depth: 'deep',
    glyph: '◆',
    accent: '#9F7AEA',
  },
  {
    key: 'prop',
    name: 'Prop Shop',
    tagline: 'No clients. No mandate. Just your own book.',
    one_liner: 'Most cash on hand. Zero LPs. Fast and scrappy.',
    starting: {
      cash: 5_000_000,
      lpIds: [],
      commodity: 'crude',
      eventBias: 'physical',
    },
    depth: 'stub',
    glyph: '▲',
    accent: '#FC8181',
  },
  {
    key: 'vol',
    name: 'Boutique Vol Fund',
    tagline: 'Niche, exotic, options-led. Small but feared.',
    one_liner: 'One specialist LP. A reputation for being early.',
    starting: {
      cash: 2_000_000,
      lpIds: ['whitfield'],
      commodity: 'crude',
      eventBias: 'physical',
    },
    depth: 'stub',
    glyph: '◇',
    accent: '#63B3ED',
  },
  {
    key: 'family',
    name: 'Family Office',
    tagline: 'Preserve, then grow. Slow money. No press.',
    one_liner: 'One conservative LP. Patience as a discipline.',
    starting: {
      cash: 2_000_000,
      lpIds: ['whitfield'],
      commodity: 'crude',
      eventBias: 'physical',
    },
    depth: 'stub',
    glyph: '◐',
    accent: '#48BB78',
  },
]

export function strategyByKey(key) {
  return FIRM_STRATEGIES.find(s => s.key === key) || FIRM_STRATEGIES[0]
}

// ── Milestone cinematics (preserved from old FounderCinematic) ─────────────
// Same tone, same letterboxed visual. Fire at the four big AUM thresholds.

export const FOUNDER_CINEMATICS = {
  1_000_000: {
    title: 'A million.',
    setting: 'After hours · the floor',
    panels: [
      'The desk is quiet for the first time today.',
      'Your phone buzzes. The number rolls over.',
      "Someone says: 'Drink?'",
      "You don't answer for a moment.",
    ],
    closer: 'The first one. Quietly the hardest.',
  },
  10_000_000: {
    title: 'Ten.',
    setting: 'The trade press · industry feature',
    panels: [
      'A journalist asks for thirty minutes.',
      'They want to know about your style.',
      "You say something measured. They print something different.",
      "Your name is on a list now.",
    ],
    closer: 'The tier above started returning your emails.',
  },
  100_000_000: {
    title: 'A hundred.',
    setting: 'The boardroom · annual letter',
    panels: [
      'You write to your investors yourself.',
      "Two paragraphs. No graph.",
      'The line they remember is the third sentence.',
      'It will be quoted at every conference for the next year.',
    ],
    closer: 'Nine figures. People watch the way you walk now.',
  },
  1_000_000_000: {
    title: 'A billion.',
    setting: 'The roof · 11pm',
    panels: [
      'You go up alone. The city is below you.',
      "You think about the day you couldn't afford the suit.",
      'You think about who left. Who stayed.',
      "The number doesn't feel like the number.",
    ],
    closer: 'A billion in AUM. Everything from here is a different story.',
  },
}

export function isMajorMilestone(value) {
  return Object.prototype.hasOwnProperty.call(FOUNDER_CINEMATICS, value)
}

// MilestoneCinematic — letterboxed scene shown when AUM crosses a major
// threshold. Lifted verbatim from the old FounderCinematic for tone parity.
export function MilestoneCinematic({ milestone, founder, onDone }) {
  const scene = FOUNDER_CINEMATICS[milestone.value]
  const [step, setStep] = useState(0)

  useEffect(() => {
    if (!scene) return
    if (step >= scene.panels.length + 1) {
      const t = setTimeout(onDone, 2200)
      return () => clearTimeout(t)
    }
    const t = setTimeout(() => setStep(s => s + 1), 2400)
    return () => clearTimeout(t)
  }, [step, scene, onDone])

  if (!scene) {
    onDone?.()
    return null
  }

  const advance = () => {
    if (step >= scene.panels.length + 1) onDone?.()
    else setStep(s => s + 1)
  }
  const onCloser = step >= scene.panels.length

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
      onClick={advance}
      className="fixed inset-0 z-[60] bg-[#F5EEDC] flex items-center justify-center px-6 cursor-pointer"
    >
      <motion.div initial={{ height: 0 }} animate={{ height: 64 }} transition={{ duration: 0.5 }} className="absolute top-0 left-0 right-0 bg-black" />
      <motion.div initial={{ height: 0 }} animate={{ height: 64 }} transition={{ duration: 0.5 }} className="absolute bottom-0 left-0 right-0 bg-black" />

      <div className="w-full max-w-xl text-center relative">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }} className="text-[10px] tracking-[0.5em] text-[#A07D18]/70 uppercase mb-4">
          {scene.setting}
        </motion.div>
        <motion.h1
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.6 }}
          className="text-[#A07D18] mb-8"
          style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 'clamp(2.5rem, 8vw, 4.5rem)', textShadow: '0 0 40px rgba(200,168,75,0.25)' }}
        >
          {scene.title}
        </motion.h1>
        {founder && (
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 0.7, scale: 1 }} transition={{ delay: 1.0 }} className="flex justify-center mb-6">
            {founder.appearance ? (
              <CharacterAvatar appearance={founder.appearance} style={founder.style} size={88} />
            ) : (
              <div className="w-20 h-20 rounded-full bg-[#1A1F2E] border border-[#A07D18]/30 flex items-center justify-center text-lg font-serif text-[#A07D18]" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
                {(founder.name || '·').slice(0, 2).toUpperCase()}
              </div>
            )}
          </motion.div>
        )}
        <div className="min-h-[160px] flex flex-col items-center justify-center gap-3 px-4">
          {scene.panels.slice(0, step + 1).map((p, i) => (
            <motion.p
              key={i}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: i === step ? 1 : 0.4, y: 0 }}
              transition={{ duration: 0.6 }}
              className="text-[#E2E8F0] leading-relaxed italic"
              style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 'clamp(1rem, 2.5vw, 1.25rem)' }}
            >
              "{p}"
            </motion.p>
          ))}
        </div>
        {onCloser && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8 }} className="mt-8">
            <div className="text-[10px] tracking-[0.4em] text-[#A07D18]/60 uppercase mb-2">The desk</div>
            <p className="text-[#A07D18]" style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 'clamp(1rem, 2.5vw, 1.3rem)', textShadow: '0 0 20px rgba(200,168,75,0.3)' }}>
              {scene.closer}
            </p>
            <div className="text-[10px] text-[#7B8B7C] mt-6 animate-pulse">tap to continue</div>
          </motion.div>
        )}
      </div>
    </motion.div>
  )
}

// ── Random name pool for the firm namer ──────────────────────────────────

const NAME_FIRSTS = ['Ashford', 'Belford', 'Cromwell', 'Devereux', 'Eaglemont', 'Fairhaven', 'Greycliff', 'Hartley', 'Inverness', 'Jardine', 'Kingsbridge', 'Lockhart', 'Marlowe', 'Northgate', 'Oakridge', 'Pemberton', 'Quayside', 'Ravenscroft', 'Sterling', 'Templeton', 'Underwood', 'Voss', 'Whitfield', 'Yardley']
const NAME_SECONDS = ['Capital', 'Partners', 'Commodities', '& Co', 'Trading', 'Resources', 'Macro', 'Mercantile', 'Holdings']

function randomFirmName(strategy) {
  const first = NAME_FIRSTS[Math.floor(Math.random() * NAME_FIRSTS.length)]
  const pool =
    strategy === 'macro'  ? ['Macro', 'Capital', 'Partners'] :
    strategy === 'prop'   ? ['Trading', 'Capital', '& Co'] :
    strategy === 'family' ? ['Holdings', '& Co', 'Partners'] :
    strategy === 'vol'    ? ['Capital', 'Partners', 'Macro'] :
                            NAME_SECONDS
  const second = pool[Math.floor(Math.random() * pool.length)]
  return `${first} ${second}`
}

// ── FoundingCinematic component (default export) ──────────────────────────

export default function FoundingCinematic({ founder, onDone }) {
  const [step, setStep] = useState(0)  // 0=strategy, 1=name, 2=year-zero
  const [strategy, setStrategy] = useState(null)
  const [firmName, setFirmName] = useState('')

  const next = () => setStep(s => s + 1)

  const pickStrategy = (s) => {
    setStrategy(s)
    setFirmName(randomFirmName(s.key))
    setTimeout(next, 200)
  }

  const finish = () => {
    onDone({ strategyKey: strategy.key, firmName: firmName.trim() || randomFirmName(strategy.key) })
  }

  return (
    <div className="fixed inset-0 z-[70] bg-[#F5EEDC] text-[#17271B] overflow-y-auto">
      <AnimatePresence mode="wait">
        {step === 0 && (
          <StrategyScreen key="step-strategy" onPick={pickStrategy} />
        )}
        {step === 1 && strategy && (
          <NameScreen
            key="step-name"
            strategy={strategy}
            firmName={firmName}
            setFirmName={setFirmName}
            onBack={() => setStep(0)}
            onNext={next}
          />
        )}
        {step === 2 && strategy && (
          <YearZeroScreen
            key="step-year-zero"
            strategy={strategy}
            firmName={firmName.trim() || randomFirmName(strategy.key)}
            founder={founder}
            onContinue={finish}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

// ── Screen 1: strategy ────────────────────────────────────────────────────

function StrategyScreen({ onPick }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="min-h-screen flex flex-col items-center px-4 py-10"
    >
      <div className="text-center mb-8 max-w-xl">
        <div className="text-[10px] tracking-[0.5em] text-[#A07D18]/70 uppercase mb-3">
          Day zero
        </div>
        <h1
          className="text-3xl sm:text-5xl mb-3"
          style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
        >
          What kind of firm?
        </h1>
        <p className="text-[#586A5B] text-sm leading-relaxed">
          You'll never be all of these. Pick what you want to be known for.
        </p>
      </div>

      <div className="w-full max-w-3xl grid grid-cols-1 sm:grid-cols-2 gap-3">
        {FIRM_STRATEGIES.map(s => (
          <motion.button
            key={s.key}
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.99 }}
            onClick={() => onPick(s)}
            className="text-left bg-[#FCF8EE] border border-[#D9CDAC] hover:border-[#A07D18]/60 hover:bg-[#0F1424] rounded-2xl px-5 py-4 transition-colors relative overflow-hidden"
          >
            <div
              aria-hidden
              className="absolute -top-6 -right-2 text-7xl opacity-10 select-none pointer-events-none"
              style={{ color: s.accent }}
            >
              {s.glyph}
            </div>
            <div className="flex items-baseline gap-2 mb-2">
              <span className="text-2xl" style={{ color: s.accent }}>{s.glyph}</span>
              <span
                className="text-lg"
                style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
              >
                {s.name}
              </span>
              {s.depth === 'stub' && (
                <span className="text-[8px] uppercase tracking-widest text-[#4a5568] ml-auto">
                  short branch
                </span>
              )}
            </div>
            <div className="text-[12px] text-[#E2E8F0] leading-snug mb-1">
              {s.tagline}
            </div>
            <div className="text-[11px] text-[#7B8B7C] italic">
              {s.one_liner}
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-[10px]">
              <Pill label="Cash"  value={`$${(s.starting.cash / 1_000_000).toFixed(1)}m`} />
              <Pill label="LPs"   value={s.starting.lpIds.length === 0 ? 'none' : `${s.starting.lpIds.length}`} />
              <Pill label="Focus" value={s.starting.commodity} />
            </div>
          </motion.button>
        ))}
      </div>
    </motion.div>
  )
}

function Pill({ label, value }) {
  return (
    <div className="bg-[#F5EEDC] border border-[#1a1f2e] rounded-md px-2 py-1">
      <div className="text-[8px] text-[#7B8B7C] uppercase tracking-widest">{label}</div>
      <div className="font-mono text-[11px] text-[#17271B] mt-0.5">{value}</div>
    </div>
  )
}

// ── Screen 2: name ────────────────────────────────────────────────────────

function NameScreen({ strategy, firmName, setFirmName, onBack, onNext }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 30 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0 }}
      className="min-h-screen flex flex-col items-center px-4 py-10"
    >
      <div className="text-center mb-8 max-w-xl">
        <div className="text-[10px] tracking-[0.5em] uppercase mb-3" style={{ color: strategy.accent }}>
          {strategy.name}
        </div>
        <h1
          className="text-3xl sm:text-5xl mb-3"
          style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
        >
          Name the firm.
        </h1>
        <p className="text-[#586A5B] text-sm">
          This will be on every letter, every line in the press, every name plate.
        </p>
      </div>

      <div className="w-full max-w-md">
        <div className="bg-[#FCF8EE] border border-[#A07D18]/30 rounded-2xl px-5 py-6">
          <div className="flex flex-col items-center gap-3 mb-5">
            <FirmMonogram name={firmName} founderName={firmName} size={72} />
          </div>
          <input
            type="text"
            value={firmName}
            onChange={e => setFirmName(e.target.value)}
            placeholder="e.g. Marlowe Capital"
            maxLength={40}
            className="w-full bg-transparent text-center text-2xl text-[#17271B] focus:outline-none border-b border-[#D9CDAC] focus:border-[#A07D18] py-2 transition-colors"
            style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
          />
          <div className="flex gap-2 mt-4">
            <button
              onClick={() => setFirmName(randomFirmName(strategy.key))}
              className="flex-1 text-[11px] px-3 py-2 rounded-md border border-[#D9CDAC] text-[#586A5B] hover:border-[#A07D18]/60 hover:text-[#A07D18] transition-colors"
            >
              ↻ Try another
            </button>
          </div>
        </div>
        <div className="flex justify-between mt-6">
          <button
            onClick={onBack}
            className="text-[11px] uppercase tracking-widest text-[#586A5B] hover:text-[#17271B]"
          >
            ← Back
          </button>
          <button
            onClick={onNext}
            disabled={firmName.trim().length === 0}
            className={`text-[11px] uppercase tracking-widest px-4 py-2 rounded-md font-semibold transition ${
              firmName.trim().length === 0
                ? 'bg-[#1a1f2e] text-[#4a5568] cursor-not-allowed'
                : 'bg-[#A07D18] text-[#17271B] hover:bg-[#d4b860]'
            }`}
          >
            Continue →
          </button>
        </div>
      </div>
    </motion.div>
  )
}

// ── Screen 3: year zero letter ────────────────────────────────────────────

function YearZeroScreen({ strategy, firmName, founder, onContinue }) {
  const founderName = founder?.name || 'The Founder'
  const cityLine = 'London'
  const today = useMemo(() => new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }), [])
  const cardRef = useRef(null)

  const opening = useMemo(() => buildYearZeroLetter({ strategy, firmName, founderName }), [strategy, firmName, founderName])

  const handleExport = async () => {
    const blob = await renderYearZeroCanvas({ strategy, firmName, founderName, today, opening })
    if (!blob) return
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${firmName.replace(/[^\w]+/g, '_')}_year_zero.png`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="min-h-screen flex flex-col items-center px-4 py-10"
    >
      <div className="text-center mb-6 max-w-xl">
        <div className="text-[10px] tracking-[0.5em] text-[#A07D18]/70 uppercase mb-3">
          Year zero · founding letter
        </div>
        <h1
          className="text-3xl sm:text-4xl mb-1"
          style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
        >
          {firmName}
        </h1>
        <p className="text-[#586A5B] text-xs italic mt-1">
          {strategy.name} · {cityLine} · {today}
        </p>
      </div>

      <div
        ref={cardRef}
        className="w-full max-w-xl rounded-lg relative overflow-hidden"
        style={{
          background: 'linear-gradient(135deg, #F7F3E8 0%, #ECE5D2 100%)',
          color: '#2A2418',
          boxShadow: '0 30px 80px rgba(0,0,0,0.6)',
          borderLeft: `4px solid ${strategy.accent}`,
        }}
      >
        <div
          aria-hidden
          className="absolute inset-0 flex items-center justify-center pointer-events-none select-none overflow-hidden"
          style={{ fontFamily: "'Playfair Display', Georgia, serif", color: 'rgba(42,36,24,0.04)', fontSize: '6rem', transform: 'rotate(-12deg)', whiteSpace: 'nowrap' }}
        >
          {firmName}
        </div>
        <div className="relative px-8 py-7">
          <div className="flex items-baseline justify-between border-b border-[#2A2418]/20 pb-3 mb-4">
            <div>
              <div className="text-base" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
                {firmName}
              </div>
              <div className="text-[10px] uppercase tracking-widest mt-0.5 opacity-60">
                {strategy.name} · {cityLine}
              </div>
            </div>
            <div className="text-[10px] uppercase tracking-widest opacity-60">
              {today}
            </div>
          </div>
          <div className="text-sm mb-3" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
            Dear partners,
          </div>
          <div className="space-y-3 text-[13px] leading-relaxed">
            {opening.map((p, i) => <p key={i}>{p}</p>)}
          </div>
          <div className="mt-6 pt-4 border-t border-[#2A2418]/15 text-[12px] italic opacity-80 whitespace-pre-line">
            {`Yours,\n${founderName}\nFounder & CIO, ${firmName}`}
          </div>
        </div>
      </div>

      <div className="mt-6 flex gap-3">
        <button
          onClick={handleExport}
          className="text-[11px] uppercase tracking-widest px-4 py-2 rounded-md border border-[#A07D18]/60 text-[#A07D18] hover:bg-[#A07D18]/10 transition"
        >
          ↓ Export as image
        </button>
        <button
          onClick={onContinue}
          className="text-[11px] uppercase tracking-widest px-5 py-2 rounded-md bg-[#A07D18] text-[#17271B] font-semibold hover:bg-[#d4b860] transition"
        >
          Enter the floor →
        </button>
      </div>
    </motion.div>
  )
}

// Year-zero letter body. Strategy-specific in tone but always Buffett-clipped.
function buildYearZeroLetter({ strategy, firmName, founderName }) {
  const lpLine = strategy.starting.lpIds.length === 0
    ? `We open with no outside capital. The book is ours, the risk is ours, the upside is ours.`
    : `We open with ${strategy.starting.lpIds.length} anchor allocation${strategy.starting.lpIds.length > 1 ? 's' : ''}. We will not lose them on the first quarter.`
  const styleLine = {
    global:  `${firmName} will trade physical and financial. We will be paid for being in the right room.`,
    macro:   `${firmName} will take few, large positions. Conviction will be priced into every line we put on.`,
    prop:    `We have no clients. Every loss is our loss. Every win is our win. The freedom is the discipline.`,
    vol:     `${firmName} will be paid for being early. We will look wrong often. We will be right when it pays.`,
    family:  `We are not in a hurry. The clock is in decades, not quarters. Capital preserved is capital that can compound.`,
  }[strategy.key]

  return [
    `It is the first day of ${firmName}. This letter will not be remarkable. The remarkable ones come later, or never.`,
    styleLine,
    lpLine,
    `What we will do this year is straightforward: hire well, take risk in proportion to what we understand, and write to you when something changes. We will not write to you when nothing has.`,
    `If we are still here in five years, then we have done the job. If we are still here in fifteen, then we have done it well.`,
  ]
}

// Canvas-rendered PNG of the year-zero letter — shareable card.
// Mirrors the on-screen letter at 2x DPI for crisp social posting.
async function renderYearZeroCanvas({ strategy, firmName, founderName, today, opening }) {
  try {
    const W = 1080, H = 1350
    const canvas = document.createElement('canvas')
    canvas.width = W; canvas.height = H
    const ctx = canvas.getContext('2d')
    if (!ctx) return null

    // Paper background
    const grad = ctx.createLinearGradient(0, 0, W, H)
    grad.addColorStop(0, '#F7F3E8')
    grad.addColorStop(1, '#ECE5D2')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, W, H)

    // Accent strip
    ctx.fillStyle = strategy.accent
    ctx.fillRect(0, 0, 12, H)

    // Watermark — large firm name in transparent grey
    ctx.save()
    ctx.translate(W/2, H/2)
    ctx.rotate(-12 * Math.PI / 180)
    ctx.font = 'italic 200px Georgia, serif'
    ctx.textAlign = 'center'
    ctx.fillStyle = 'rgba(42,36,24,0.04)'
    ctx.fillText(firmName, 0, 60)
    ctx.restore()

    // Letterhead
    ctx.fillStyle = '#2A2418'
    ctx.font = '600 38px Georgia, serif'
    ctx.textAlign = 'left'
    ctx.fillText(firmName, 90, 110)
    ctx.font = '20px sans-serif'
    ctx.fillStyle = 'rgba(42,36,24,0.6)'
    ctx.fillText(`${strategy.name.toUpperCase()} · LONDON`, 90, 145)
    ctx.textAlign = 'right'
    ctx.fillText(today.toUpperCase(), W - 90, 145)

    // Divider
    ctx.strokeStyle = 'rgba(42,36,24,0.2)'
    ctx.lineWidth = 1
    ctx.beginPath(); ctx.moveTo(90, 170); ctx.lineTo(W - 90, 170); ctx.stroke()

    // Salutation
    ctx.fillStyle = '#2A2418'
    ctx.font = '500 30px Georgia, serif'
    ctx.textAlign = 'left'
    ctx.fillText('Dear partners,', 90, 230)

    // Body — word-wrap each paragraph
    ctx.font = '26px Georgia, serif'
    let y = 290
    const maxWidth = W - 180
    const lineH = 38
    for (const para of opening) {
      const lines = wrapText(ctx, para, maxWidth)
      for (const line of lines) {
        ctx.fillText(line, 90, y)
        y += lineH
      }
      y += 16
    }

    // Signoff
    y = Math.max(y + 30, H - 200)
    ctx.strokeStyle = 'rgba(42,36,24,0.15)'
    ctx.beginPath(); ctx.moveTo(90, y); ctx.lineTo(W - 90, y); ctx.stroke()
    y += 35
    ctx.font = 'italic 22px Georgia, serif'
    ctx.fillStyle = 'rgba(42,36,24,0.8)'
    ctx.fillText('Yours,', 90, y); y += 30
    ctx.fillText(founderName, 90, y); y += 28
    ctx.fillText(`Founder & CIO, ${firmName}`, 90, y)

    const blob = await new Promise(res => canvas.toBlob(res, 'image/png'))
    return blob
  } catch (e) {
    console.warn('year-zero canvas failed', e)
    return null
  }
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ')
  const lines = []
  let line = ''
  for (const w of words) {
    const test = line ? `${line} ${w}` : w
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line)
      line = w
    } else {
      line = test
    }
  }
  if (line) lines.push(line)
  return lines
}
