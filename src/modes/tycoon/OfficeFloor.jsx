// OfficeFloor — visual scene for one office. Renders each desk as a
// stylised workstation with a glowing monitor, the trader's avatar seated
// behind it, a nameplate, and a live earnings tag. Clicking a desk selects
// it (parent shows detail panel with Train/Fire actions). Empty desks act
// as Hire buttons.
//
// All visuals are pure SVG / inline CSS so it runs anywhere and renders
// crisp at any size.

import React, { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { traderRevPerSec } from '../../engine/firmEngine.js'
import CharacterAvatar from '../../components/shared/CharacterAvatar.jsx'

export default function OfficeFloor({
  office,
  traders,
  state,
  selectedId,
  newsAffected = [],   // commodity keys that have active news right now
  pendingNewsCommodities = [], // commodities with UNRESOLVED reactions — phones ring
  revenueShare = 0,    // 0..1 — this office's contribution to total firm revenue
  onSelect,
  onClickEmpty,
}) {
  const slots = office.slots
  // Build a list of slot positions: trader or null
  const desks = []
  for (let i = 0; i < slots; i++) {
    desks.push(traders[i] || null)
  }

  return (
    <div className="relative">
      {/* Floor row — horizontal scroll on small screens if more than ~4 desks */}
      <div
        className="relative flex items-end gap-2 overflow-x-auto pb-3 pt-4 px-3 rounded-xl border border-[#1a1f2e]"
        style={{
          background: 'linear-gradient(180deg, #0c1018 0%, #080b13 60%, #050810 100%)',
          minHeight: 170,
          // Window-frame vignette — soft inset shadow simulates depth
          boxShadow:
            'inset 0 0 40px rgba(0,0,0,0.5), inset 0 1px 0 rgba(200,168,75,0.08)',
        }}
      >
        {/* Day/night sweep — 60s cycle. Ceiling brightness oscillates so the
            screen always has slow ambient motion. Pure CSS keyframe. */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse at top, rgba(200,168,75,0.18) 0%, transparent 65%)',
            animation: 'comodex-floor-daynight 60s ease-in-out infinite',
            mixBlendMode: 'screen',
          }}
        />
        <style>{`
          @keyframes comodex-floor-daynight {
            0%   { opacity: 0.40; }
            50%  { opacity: 1.00; }
            100% { opacity: 0.40; }
          }
          @keyframes comodex-avatar-breathe {
            0%   { transform: translateY(0)    scale(1); }
            50%  { transform: translateY(-1px) scale(1.015); }
            100% { transform: translateY(0)    scale(1); }
          }
          @keyframes comodex-cloud-drift {
            from { transform: translateX(-20%); }
            to   { transform: translateX(120%); }
          }
        `}</style>

        {/* Ambient ceiling stripe — suggests overhead lighting */}
        <div
          className="absolute left-0 right-0 top-0 h-3 pointer-events-none"
          style={{
            background:
              'linear-gradient(180deg, rgba(200,168,75,0.10) 0%, rgba(200,168,75,0) 100%)',
          }}
        />
        {/* Floor stripe at bottom — intensity scales with this office's
            revenue share, so the most productive floor literally glows brighter */}
        <div
          className="absolute left-0 right-0 bottom-0 pointer-events-none"
          style={{
            height: 4 + revenueShare * 16,
            background: `linear-gradient(180deg, transparent, rgba(200,168,75,${0.05 + revenueShare * 0.30}))`,
            transition: 'all 1.2s ease-out',
          }}
        />
        {/* Office productivity glow — radial pool that grows with share */}
        {revenueShare > 0.01 && (
          <div
            className="absolute left-0 right-0 bottom-0 pointer-events-none"
            style={{
              height: 80,
              background: `radial-gradient(ellipse at center bottom, rgba(200,168,75,${0.10 + revenueShare * 0.25}) 0%, transparent 70%)`,
              transition: 'all 1.2s ease-out',
            }}
          />
        )}

        {/* Window-frame vignette — corner glows that suggest a glass office */}
        <div
          className="absolute inset-0 pointer-events-none rounded-xl"
          style={{
            boxShadow:
              'inset 0 0 80px 4px rgba(0,0,0,0.55)',
          }}
        />

        {/* Glass-reflection sweep — a diagonal highlight slides across every ~14s,
            like sun catching the office windows */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-xl">
          <div
            className="absolute"
            style={{
              top: '-50%',
              left: '-30%',
              width: '60%',
              height: '200%',
              transform: 'rotate(18deg)',
              background:
                'linear-gradient(90deg, transparent 0%, rgba(200,168,75,0.06) 40%, rgba(255,255,255,0.10) 50%, rgba(200,168,75,0.06) 60%, transparent 100%)',
              animation: 'comodex-glass-sweep 14s ease-in-out infinite',
              mixBlendMode: 'screen',
            }}
          />
          <style>{`
            @keyframes comodex-glass-sweep {
              0%   { transform: translateX(-30%) rotate(18deg); opacity: 0; }
              30%  {                                            opacity: 1; }
              70%  {                                            opacity: 1; }
              100% { transform: translateX(180%) rotate(18deg); opacity: 0; }
            }
          `}</style>
        </div>

        {/* Subtle city silhouette behind the desks — gives each office identity */}
        <CitySilhouette cityKey={office.key} />

        {/* Wall sign — firm name etched into the back wall above the silhouette */}
        <FirmSign firmName={state?.firmName} cityLabel={office.label} />

        {/* Aerial particle drift — soft motes catching the ceiling light */}
        <AmbientParticles />

        {desks.map((trader, i) => trader ? (
          <Desk
            key={trader.id}
            trader={trader}
            state={state}
            office={office}
            isSelected={selectedId === trader.id}
            isAffectedByNews={newsAffected.includes(trader.specialization)}
            phoneRinging={pendingNewsCommodities.includes(trader.specialization)}
            onClick={() => onSelect(trader.id)}
          />
        ) : (
          <EmptyDesk
            key={`empty-${i}`}
            onClick={() => onClickEmpty(office.key)}
          />
        ))}
      </div>
    </div>
  )
}

// ── Single desk (occupied) ─────────────────────────────────────────────────

// Skill thresholds for tier promotion (mirror of TRADER_TIERS in traderPool.js)
// junior 3-5, analyst 5-7, senior 7-9, star 9-10, legend 10-11
function nextTierPct(trader) {
  const skill = trader?.skill || 0
  if (skill < 5)  return ((skill - 3) / 2) * 100   // junior → analyst
  if (skill < 7)  return ((skill - 5) / 2) * 100   // analyst → senior
  if (skill < 9)  return ((skill - 7) / 2) * 100   // senior → star
  if (skill < 10) return ((skill - 9)) * 100       // star → legend
  return 100                                        // maxed
}

const TRADE_LINES = [
  'WTI long', 'BRENT short', 'crude calendar', 'gas vol', 'gold/USD',
  'copper spread', 'wheat carry', 'natgas storage',
]

// Original one-liners that occasionally float above traders' heads.
// Pure flavour, evoke a busy desk — never specific or actionable.
const SPEAK_LINES = [
  "I'm seeing a flow.",
  "Get me the broker.",
  "Tighten the stop.",
  "That's a fade.",
  "Bid, mine.",
  "Compliance won't like that.",
  "Roll the position.",
  "Held bid, no offer.",
  "Print it.",
  "Hold the spread.",
  "I'd lift that.",
  "Half clip done.",
  "Light volume here.",
  "It's a one-way today.",
  "Take it off the screen.",
  "Watch the close.",
  "Same call as yesterday.",
  "Where's the flow?",
  "Front-month getting bid.",
  "Curve looks tired.",
]

function Desk({ trader, state, office, isSelected, isAffectedByNews, phoneRinging, onClick }) {
  const perSec = +traderRevPerSec(trader, state).toFixed(2)
  const specMatch = office.specialization === trader.specialization
  // Volume share — this trader's contribution vs the office's total
  const officeTotal = (state.traders || [])
    .filter(t => (t.officeKey || state.offices?.[0]?.key) === office.key)
    .reduce((s, t) => s + traderRevPerSec(t, state), 0)
  const sharePct = officeTotal > 0 ? Math.min(100, (perSec / officeTotal) * 100) : 0
  // Periodic activity ping — a small +£X bubble rises from the monitor
  const [ping, setPing] = useState(null)
  const pingIdRef = React.useRef(0)
  useEffect(() => {
    const fire = () => {
      pingIdRef.current += 1
      const magnitude = perSec * (3 + Math.random() * 6)
      const action = TRADE_LINES[Math.floor(Math.random() * TRADE_LINES.length)]
      setPing({ id: pingIdRef.current, magnitude, action })
    }
    const initial = setTimeout(fire, 600 + Math.random() * 1200)
    const id = setInterval(fire, 4500 + Math.random() * 3500)
    return () => { clearTimeout(initial); clearInterval(id) }
  }, [perSec])

  // News-resolution flash. When a news event matching this trader's commodity
  // resolves (reaction set), flash the monitor green/red for ~1s based on win/loss.
  const seenResolutionsRef = React.useRef(new Set())
  const [flash, setFlash] = useState(null)  // 'win' | 'loss' | 'hedge' | null
  useEffect(() => {
    for (const a of (state.activeNews || [])) {
      if (a.reaction == null || a.reaction === 'flat') continue
      const def = NEWS_EVENTS.find(n => n.id === a.id)
      if (!def) continue
      if (def.commodity !== trader.specialization && def.commodity !== '*') continue
      const key = `${a.id}:${a.startedAt}`
      if (seenResolutionsRef.current.has(key)) continue
      seenResolutionsRef.current.add(key)
      // Determine win/loss using the snap on the news entry (set when reaction was applied)
      const verdict = a.snap > 1 ? 'win' : a.snap < -1 ? 'loss' : 'hedge'
      setFlash({ verdict, at: Date.now() })
      const t = setTimeout(() => setFlash(null), 1200)
      return () => clearTimeout(t)
    }
  }, [state.activeNews, trader.specialization])

  // Promotion ceremony — fire a confetti burst when the trader's tier changes upward.
  const lastTierRef = React.useRef(trader.tierKey)
  const [promoBurst, setPromoBurst] = useState(null)
  useEffect(() => {
    if (lastTierRef.current && lastTierRef.current !== trader.tierKey) {
      // Determine if this was an UP-tier (training) — compare known order
      const order = ['junior', 'analyst', 'senior', 'star', 'legend']
      const wentUp = order.indexOf(trader.tierKey) > order.indexOf(lastTierRef.current)
      if (wentUp) {
        setPromoBurst({ at: Date.now(), tier: trader.tierKey, color: trader.tierColor })
        const t = setTimeout(() => setPromoBurst(null), 1800)
        return () => clearTimeout(t)
      }
    }
    lastTierRef.current = trader.tierKey
  }, [trader.tierKey, trader.tierColor])

  // Speak bubble — occasional one-liner above the trader's head. Pure flavour.
  const [speak, setSpeak] = useState(null)
  useEffect(() => {
    const fire = () => {
      const line = SPEAK_LINES[Math.floor(Math.random() * SPEAK_LINES.length)]
      setSpeak({ line, at: Date.now() })
      setTimeout(() => setSpeak(null), 3500)
    }
    // Stagger first fire so traders don't all speak at once on mount
    const initial = setTimeout(fire, 8_000 + Math.random() * 25_000)
    const id = setInterval(fire, 30_000 + Math.random() * 30_000)
    return () => { clearTimeout(initial); clearInterval(id) }
  }, [])

  const monitorBorder = isAffectedByNews
    ? '#C8A84B'
    : specMatch
      ? '#C8A84B'
      : '#2D3748'
  const monitorGlow = isAffectedByNews
    ? 'drop-shadow(0 0 10px rgba(200,168,75,0.5))'
    : specMatch
      ? 'drop-shadow(0 0 6px rgba(200,168,75,0.3))'
      : 'drop-shadow(0 0 4px rgba(72,187,120,0.18))'
  const screenColour = isAffectedByNews ? '#C8A84B' : '#48BB78'

  return (
    <button
      onClick={onClick}
      className="flex-shrink-0 relative group focus:outline-none"
      style={{ width: 92 }}
    >
      {/* Floating ping above the monitor + a money-streak particle that flies further up */}
      <AnimatePresence>
        {ping && (
          <React.Fragment key={ping.id}>
            <motion.div
              initial={{ opacity: 0, y: 0 }}
              animate={{ opacity: [0, 1, 1, 0], y: -22 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 2.4, ease: 'easeOut' }}
              onAnimationComplete={() => setPing(null)}
              className="absolute left-1/2 -translate-x-1/2 -top-1 font-mono text-[10px] z-10 pointer-events-none whitespace-nowrap"
              style={{
                color: '#48BB78',
                textShadow: '0 0 6px rgba(72,187,120,0.6)',
              }}
            >
              +£{Math.round(ping.magnitude)}
            </motion.div>
            {/* Gold money streak — flies up and out toward the AUM area */}
            <motion.span
              initial={{ opacity: 0, y: 0, scale: 0.5 }}
              animate={{ opacity: [0, 1, 1, 0], y: -90, scale: 1 }}
              transition={{ duration: 1.8, ease: 'easeOut' }}
              className="absolute left-1/2 -translate-x-1/2 top-3 z-20 pointer-events-none"
              style={{
                width: 5,
                height: 5,
                borderRadius: '50%',
                background: '#C8A84B',
                boxShadow: '0 0 10px rgba(200,168,75,0.9), 0 0 4px rgba(200,168,75,1)',
              }}
            />
          </React.Fragment>
        )}
      </AnimatePresence>

      {/* Just-hired sash — appears for ~3 seconds on freshly hired desks */}
      {trader.hiredAt && (Date.now() - trader.hiredAt) < 4000 && (
        <motion.div
          initial={{ opacity: 0, x: -20, rotate: -16 }}
          animate={{ opacity: 1, x: 0, rotate: -16 }}
          exit={{ opacity: 0 }}
          className="absolute z-30 pointer-events-none"
          style={{
            top: 22,
            left: -6,
            background: 'linear-gradient(90deg, #C8A84B, #E8C56B)',
            color: '#0A0E1A',
            fontSize: 8,
            fontWeight: 700,
            letterSpacing: '0.18em',
            padding: '2px 6px',
            borderRadius: 2,
            boxShadow: '0 0 12px rgba(200,168,75,0.7)',
            transformOrigin: 'left center',
          }}
        >
          JUST HIRED
        </motion.div>
      )}

      {/* Speak bubble — occasional one-liner above the trader's head */}
      <AnimatePresence>
        {speak && (
          <motion.div
            initial={{ opacity: 0, y: 4, scale: 0.85 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.95 }}
            transition={{ duration: 0.35 }}
            className="absolute left-1/2 -translate-x-1/2 -top-7 z-30 pointer-events-none whitespace-nowrap"
          >
            <div
              className="text-[10px] px-2 py-1 rounded-md bg-[#FCF8EE] border border-[#D9CDAC] text-[#E2E8F0] shadow-lg"
              style={{ fontFamily: "'Playfair Display', Georgia, serif", fontStyle: 'italic' }}
            >
              "{speak.line}"
            </div>
            {/* Tail */}
            <div
              className="absolute left-1/2 -translate-x-1/2 -bottom-1 w-2 h-2 rotate-45"
              style={{ background: '#0D1220', borderRight: '1px solid #2D3748', borderBottom: '1px solid #2D3748' }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Promotion confetti burst — fires when trader crosses a tier upward */}
      <AnimatePresence>
        {promoBurst && (
          <div className="absolute inset-0 z-30 pointer-events-none flex items-center justify-center">
            {/* "Promoted" label */}
            <motion.div
              initial={{ opacity: 0, y: 6, scale: 0.8 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.3 }}
              className="absolute -top-3 left-1/2 -translate-x-1/2 text-[9px] font-semibold tracking-widest uppercase whitespace-nowrap"
              style={{ color: promoBurst.color, textShadow: `0 0 8px ${promoBurst.color}` }}
            >
              Promoted
            </motion.div>
            {/* Confetti — 14 particles flying outward */}
            {Array.from({ length: 14 }).map((_, i) => {
              const angle = (Math.PI * 2 * i) / 14 + (Math.random() - 0.5) * 0.4
              const dist = 36 + Math.random() * 24
              return (
                <motion.span
                  key={i}
                  initial={{ x: 0, y: 0, opacity: 1, scale: 0.6 }}
                  animate={{
                    x: Math.cos(angle) * dist,
                    y: Math.sin(angle) * dist,
                    opacity: 0,
                    scale: 1,
                  }}
                  transition={{ duration: 1.2, ease: 'easeOut', delay: Math.random() * 0.1 }}
                  className="absolute"
                  style={{
                    width: 4,
                    height: 4,
                    borderRadius: '50%',
                    background: i % 2 === 0 ? promoBurst.color : '#F7FAFC',
                    boxShadow: `0 0 6px ${promoBurst.color}`,
                  }}
                />
              )
            })}
          </div>
        )}
      </AnimatePresence>

      {/* Reaction flash — green for a winning call, red for a wrong one, briefly tints the monitor */}
      <AnimatePresence>
        {flash && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.85, 0] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.0, ease: 'easeOut' }}
            className="absolute left-1/2 -translate-x-1/2 top-1 rounded-md pointer-events-none"
            style={{
              width: 72,
              height: 44,
              background:
                flash.verdict === 'win'  ? 'rgba(72,187,120,0.5)'  :
                flash.verdict === 'loss' ? 'rgba(252,129,129,0.5)' :
                                            'rgba(160,174,192,0.4)',
              boxShadow:
                flash.verdict === 'win'
                  ? '0 0 24px rgba(72,187,120,0.85)'
                  : flash.verdict === 'loss'
                  ? '0 0 24px rgba(252,129,129,0.85)'
                  : '0 0 18px rgba(160,174,192,0.6)',
            }}
          />
        )}
      </AnimatePresence>

      {/* Phone ringing overlay — fires when news affects this trader and reaction is pending */}
      <AnimatePresence>
        {phoneRinging && (
          <motion.div
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.6 }}
            className="absolute left-0 top-12 z-20 pointer-events-none"
            style={{ filter: 'drop-shadow(0 0 6px rgba(252,129,129,0.85))' }}
          >
            <motion.div
              animate={{ rotate: [-12, 12, -12] }}
              transition={{ duration: 0.32, repeat: Infinity, ease: 'easeInOut' }}
              style={{ transformOrigin: 'center' }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <path
                  d="M5.5 4.5c0 9 5 14 14 14l2-3.5-4-2-1.5 1.5c-2-1-3.5-2.5-4.5-4.5l1.5-1.5-2-4-3.5 0z"
                  fill="#FC8181"
                  stroke="#0A0E1A"
                  strokeWidth="0.6"
                  strokeLinejoin="round"
                />
              </svg>
            </motion.div>
            {/* Sound waves */}
            <motion.span
              animate={{ opacity: [0.2, 0.8, 0.2], scale: [0.9, 1.3, 0.9] }}
              transition={{ duration: 0.6, repeat: Infinity }}
              className="absolute -inset-1 rounded-full"
              style={{ border: '1px solid rgba(252,129,129,0.6)' }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Monitor stack — 1 screen for juniors/analysts, 2 for senior, 3 for star+ */}
      <div
        className="relative mx-auto"
        style={{ width: 72, height: 48, filter: monitorGlow }}
      >
        <MonitorStack
          tierKey={trader.tierKey}
          screenColour={screenColour}
          monitorBorder={monitorBorder}
          isSelected={isSelected}
          isAffectedByNews={isAffectedByNews}
        />
        {/* Spec match glow ring */}
        {specMatch && (
          <div
            className="absolute inset-0 rounded-md pointer-events-none"
            style={{
              boxShadow: 'inset 0 0 12px rgba(200,168,75,0.18)',
            }}
          />
        )}
      </div>

      {/* Desk top + props (coffee, phone, papers) — small SVG details */}
      <div className="relative mx-auto" style={{ width: 88, marginTop: -1 }}>
        {/* The surface itself */}
        <div
          style={{
            width: 88,
            height: 4,
            background: 'linear-gradient(180deg, #1a1f2e 0%, #0d1220 100%)',
            borderRadius: 2,
          }}
        />
        {/* Props sit just above the surface */}
        <DeskProps traderId={trader.id} />
      </div>

      {/* Monitor reflection on the desk top — small glow that suggests light
          spilling onto the surface */}
      <div
        className="absolute pointer-events-none"
        style={{
          left: '50%',
          transform: 'translateX(-50%)',
          top: 50,
          width: 60,
          height: 6,
          background: `radial-gradient(ellipse at center, ${screenColour}30 0%, transparent 70%)`,
          filter: 'blur(2px)',
        }}
      />

      {/* Trader avatar — sits "behind" the desk, ringed by tier colour, breathes idly */}
      <div
        className="relative mx-auto -mt-1"
        style={{
          width: 52,
          height: 52,
          // Per-trader phase offset so they don't all breathe in sync
          animation: `comodex-avatar-breathe 3.6s ease-in-out infinite`,
          animationDelay: `${(trader.id || '').length * 0.13}s`,
        }}
      >
        {/* Tier ring — coloured halo under the avatar */}
        <div
          className="absolute inset-0 rounded-full pointer-events-none"
          style={{
            border: `2px solid ${trader.tierColor}`,
            boxShadow: `0 0 8px ${trader.tierColor}55, inset 0 0 4px ${trader.tierColor}33`,
            opacity: 0.85,
          }}
        />
        <div className="absolute" style={{ top: 2, left: 2 }}>
          <CharacterAvatar appearance={trader.appearance} style={trader.style} size={48} />
        </div>
        {/* Tier dot bottom-right of avatar */}
        <span
          className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full"
          style={{ background: trader.tierColor, boxShadow: `0 0 6px ${trader.tierColor}` }}
          title={trader.tierLabel}
        />
      </div>

      {/* Chair back hint */}
      <div
        className="mx-auto mt-0.5 rounded-sm"
        style={{ width: 24, height: 4, background: '#1a1f2e' }}
      />

      {/* Nameplate */}
      <div className="mt-1 text-center">
        <div
          className="text-[10px] truncate px-1"
          style={{
            fontFamily: "'Playfair Display', Georgia, serif",
            color: isSelected ? '#C8A84B' : '#E2E8F0',
          }}
        >
          {trader.name.split(' ')[0]}
        </div>
        <div className="text-[9px] font-mono text-[#48BB78] leading-none">
          +£{perSec.toFixed(1)}/s
        </div>
        {/* Volume share bar — contribution vs office total */}
        <div className="mx-auto mt-1 h-0.5 bg-[#13192a] rounded-full overflow-hidden" style={{ width: 56 }}>
          <div
            className="h-full rounded-full transition-all duration-700"
            style={{
              width: `${sharePct}%`,
              background: 'linear-gradient(90deg, #C8A84B 0%, #E8C56B 100%)',
              boxShadow: '0 0 4px rgba(200,168,75,0.6)',
            }}
          />
        </div>
        {/* Skill progress toward next tier — fills the bar as the trader trains */}
        <div className="mx-auto mt-1 h-0.5 bg-[#13192a] rounded-full overflow-hidden" style={{ width: 56 }}>
          <div
            className="h-full rounded-full transition-all duration-700"
            style={{
              width: `${nextTierPct(trader)}%`,
              background: trader.tierColor,
              opacity: 0.7,
            }}
            title="Progress to next tier"
          />
        </div>
      </div>

      {/* Selection underline */}
      {isSelected && (
        <motion.div
          layoutId="desk-selection-underline"
          className="absolute -bottom-1 left-1 right-1 h-0.5 rounded-full"
          style={{ background: '#C8A84B', boxShadow: '0 0 8px #C8A84B' }}
        />
      )}
    </button>
  )
}

// MonitorStack — renders 1, 2, or 3 monitors depending on tier.
// Junior/Analyst: 1 monitor. Senior: 2. Star/Legend: 3.
// All within the same 72×48 footprint — secondary monitors are smaller and
// flank the primary, making higher tiers visibly more "kitted out."
function MonitorStack({ tierKey, screenColour, monitorBorder, isSelected, isAffectedByNews }) {
  const count = tierKey === 'star' || tierKey === 'legend' ? 3
              : tierKey === 'senior' ? 2
              : 1
  return (
    <svg viewBox="0 0 72 48" width={72} height={48} className="block">
      {/* Stand */}
      <rect x="32" y="41" width="8" height="3" fill="#2D3748" />
      <rect x="22" y="44" width="28" height="2" rx="1" fill="#1a1f2e" />

      {count === 1 && (
        <SingleMonitor x={1} y={1} w={70} h={40} screenColour={screenColour} monitorBorder={monitorBorder} isSelected={isSelected} isAffectedByNews={isAffectedByNews} />
      )}

      {count === 2 && (
        <>
          <SingleMonitor x={1}  y={5}  w={36} h={36} screenColour={screenColour} monitorBorder={monitorBorder} isSelected={isSelected} isAffectedByNews={isAffectedByNews} small />
          <SingleMonitor x={37} y={1}  w={34} h={40} screenColour={screenColour} monitorBorder={monitorBorder} isSelected={isSelected} isAffectedByNews={isAffectedByNews} />
        </>
      )}

      {count === 3 && (
        <>
          <SingleMonitor x={0}   y={9}  w={22} h={32} screenColour={screenColour} monitorBorder={monitorBorder} isSelected={isSelected} isAffectedByNews={isAffectedByNews} small />
          <SingleMonitor x={23}  y={2}  w={26} h={39} screenColour={screenColour} monitorBorder={monitorBorder} isSelected={isSelected} isAffectedByNews={isAffectedByNews} />
          <SingleMonitor x={50}  y={9}  w={22} h={32} screenColour={screenColour} monitorBorder={monitorBorder} isSelected={isSelected} isAffectedByNews={isAffectedByNews} small />
        </>
      )}
    </svg>
  )
}

function SingleMonitor({ x, y, w, h, screenColour, monitorBorder, isSelected, isAffectedByNews, small }) {
  const innerX = x + 2
  const innerY = y + 2
  const innerW = w - 4
  const innerH = h - 4
  return (
    <g>
      <rect
        x={x} y={y} width={w} height={h} rx="3"
        fill="#0D1220"
        stroke={monitorBorder}
        strokeWidth={isSelected ? 1.6 : 1.0}
      />
      <rect x={innerX} y={innerY} width={innerW} height={innerH} rx="1.5" fill="#000510" />
      {/* Mini chart inside the screen */}
      <ScreenChart
        colour={screenColour}
        affected={isAffectedByNews}
        x={innerX}
        y={innerY}
        w={innerW}
        h={innerH}
        small={small}
      />
    </g>
  )
}

// Animated price line on the monitor screen — uses SVG <animate> so it
// runs without a re-render. Now parameterised so multiple monitors can render
// charts at different positions/sizes within one parent SVG.
function ScreenChart({ colour = '#48BB78', affected = false, x = 3, y = 3, w = 66, h = 36, small = false }) {
  // Normalised wave shapes (y-values 0..1) — three states animate between
  const waveA = [0.70, 0.60, 0.80, 0.45, 0.65, 0.30, 0.55, 0.20, 0.50, 0.30, 0.38]
  const waveB = [0.45, 0.70, 0.35, 0.60, 0.25, 0.55, 0.18, 0.45, 0.30, 0.60, 0.38]
  const waveC = [0.60, 0.30, 0.50, 0.30, 0.45, 0.20, 0.50, 0.30, 0.55, 0.20, 0.42]
  const N = waveA.length
  const xs = Array.from({ length: N }, (_, i) => x + (i / (N - 1)) * w)
  const toPath = (wave) =>
    wave.map((v, i) => `${i === 0 ? 'M' : 'L'}${xs[i].toFixed(1)},${(y + v * h).toFixed(1)}`).join(' ')
  const pa = toPath(waveA)
  const pb = toPath(waveB)
  const pc = toPath(waveC)
  const cursorX = x + w - 2
  const cursorY = y + h * 0.45
  return (
    <>
      {/* Background grid lines */}
      <line x1={x} y1={y + h * 0.30} x2={x + w} y2={y + h * 0.30} stroke="#0d1822" strokeWidth="0.3" />
      <line x1={x} y1={y + h * 0.55} x2={x + w} y2={y + h * 0.55} stroke="#0d1822" strokeWidth="0.3" />
      <line x1={x} y1={y + h * 0.78} x2={x + w} y2={y + h * 0.78} stroke="#0d1822" strokeWidth="0.3" />
      {/* Live chart */}
      <path
        fill="none"
        stroke={colour}
        strokeWidth={small ? 0.7 : 0.9}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={affected ? 1 : 0.85}
      >
        <animate
          attributeName="d"
          values={`${pa};${pb};${pc};${pa}`}
          dur="3s"
          repeatCount="indefinite"
        />
      </path>
      {/* CRT scan line — drifts down the screen for vintage terminal feel */}
      <line
        x1={x} y1={y}
        x2={x + w} y2={y}
        stroke={colour}
        strokeWidth="0.4"
        opacity="0.35"
      >
        <animate
          attributeName="y1"
          values={`${y};${y + h};${y}`}
          dur="2.6s"
          repeatCount="indefinite"
        />
        <animate
          attributeName="y2"
          values={`${y};${y + h};${y}`}
          dur="2.6s"
          repeatCount="indefinite"
        />
      </line>
      {/* Subtle phosphor scan lines (always-on horizontal striping) */}
      <line x1={x} y1={y + h * 0.20} x2={x + w} y2={y + h * 0.20} stroke="#000510" strokeWidth="0.18" opacity="0.55" />
      <line x1={x} y1={y + h * 0.45} x2={x + w} y2={y + h * 0.45} stroke="#000510" strokeWidth="0.18" opacity="0.55" />
      <line x1={x} y1={y + h * 0.65} x2={x + w} y2={y + h * 0.65} stroke="#000510" strokeWidth="0.18" opacity="0.55" />
      <line x1={x} y1={y + h * 0.85} x2={x + w} y2={y + h * 0.85} stroke="#000510" strokeWidth="0.18" opacity="0.55" />
      {/* Tick cursor — small dot blinking at the right edge */}
      <circle cx={cursorX} cy={cursorY} r={small ? 0.7 : 1} fill={colour}>
        <animate attributeName="opacity" values="1;0.2;1" dur="1.2s" repeatCount="indefinite" />
      </circle>
    </>
  )
}

// ── Desk props ──────────────────────────────────────────────────────────
// Small SVG details that sit on the desk surface — coffee mug, phone
// receiver, paper stack. Combo selected deterministically per trader id
// so each desk is visually distinct and consistent across renders.
function DeskProps({ traderId = '' }) {
  const seed = String(traderId).split('').reduce((s, c) => s + c.charCodeAt(0), 0)
  const has = {
    mug:    (seed % 3) !== 0,
    phone:  (Math.floor(seed / 3) % 4) !== 0,
    papers: (Math.floor(seed / 7) % 2) === 0,
    plant:  (Math.floor(seed / 11) % 7) === 0,  // rare
  }
  return (
    <div
      className="absolute"
      style={{ left: 0, right: 0, bottom: 4, height: 8, pointerEvents: 'none' }}
    >
      <svg viewBox="0 0 88 8" preserveAspectRatio="none" className="w-full h-full">
        {has.papers && (
          <g>
            <rect x="6"  y="3" width="8" height="4" fill="#E2E8F0" opacity="0.7" rx="0.5" />
            <rect x="7"  y="2" width="8" height="4" fill="#F7FAFC" opacity="0.6" rx="0.5" />
          </g>
        )}
        {has.mug && (
          <g>
            <rect x="20" y="2" width="5" height="5" rx="1" fill="#0D1220" stroke="#C8A84B" strokeWidth="0.4" />
            {/* Handle */}
            <path d="M 25 3.5 Q 27 4 25 5.5" stroke="#C8A84B" strokeWidth="0.4" fill="none" />
            {/* Steam */}
            <path d="M 22 1 q 0.5 -1 0 -2" stroke="#A0AEC0" strokeWidth="0.3" fill="none" opacity="0.6">
              <animate attributeName="opacity" values="0.2;0.7;0.2" dur="2.5s" repeatCount="indefinite" />
            </path>
          </g>
        )}
        {has.phone && (
          <g>
            {/* Phone base */}
            <rect x="68" y="4" width="10" height="3" rx="0.5" fill="#0D1220" stroke="#2D3748" strokeWidth="0.3" />
            {/* Receiver */}
            <rect x="69" y="2" width="8" height="2" rx="1" fill="#1a1f2e" stroke="#2D3748" strokeWidth="0.3" />
          </g>
        )}
        {has.plant && (
          <g>
            <rect x="58" y="4" width="4" height="3" rx="0.3" fill="#3B5249" />
            <ellipse cx="60" cy="3" rx="2.5" ry="1.5" fill="#48BB78" opacity="0.85" />
            <ellipse cx="59" cy="2" rx="1.2" ry="1.2" fill="#48BB78" opacity="0.7" />
            <ellipse cx="61" cy="2" rx="1.2" ry="1.2" fill="#48BB78" opacity="0.7" />
          </g>
        )}
      </svg>
    </div>
  )
}

// ── Wall signage ─────────────────────────────────────────────────────────
// Etched firm name on the back wall — fades with the day/night cycle so it
// breathes with the floor.
function FirmSign({ firmName, cityLabel }) {
  if (!firmName) return null
  return (
    <div
      className="absolute left-0 right-0 top-1 text-center pointer-events-none"
      style={{
        zIndex: 1,
        opacity: 0.18,
      }}
    >
      <div
        className="inline-block"
        style={{
          fontFamily: "'Playfair Display', Georgia, serif",
          fontSize: 11,
          letterSpacing: '0.35em',
          color: '#C8A84B',
          textShadow: '0 0 4px rgba(200,168,75,0.6)',
        }}
      >
        {firmName.toUpperCase()}
      </div>
      <div
        className="text-[8px] tracking-[0.5em] uppercase"
        style={{ color: '#C8A84B', opacity: 0.6, marginTop: -2 }}
      >
        {cityLabel}
      </div>
    </div>
  )
}

// ── Ambient particles ────────────────────────────────────────────────────
// Slow-drifting motes above the floor. Pure CSS with one-time per-particle
// random positions baked into inline style. Very subtle.
function AmbientParticles() {
  // Static seed positions so the layout is stable across renders
  const motes = React.useMemo(() => Array.from({ length: 14 }, () => ({
    left: Math.random() * 100,
    bottom: 10 + Math.random() * 50,
    delay: Math.random() * 12,
    duration: 14 + Math.random() * 10,
    size: 1 + Math.random() * 2,
    drift: (Math.random() - 0.5) * 60,
    opacity: 0.10 + Math.random() * 0.20,
  })), [])
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {motes.map((m, i) => (
        <span
          key={i}
          className="absolute rounded-full"
          style={{
            left: `${m.left}%`,
            bottom: `${m.bottom}%`,
            width: m.size,
            height: m.size,
            background: '#C8A84B',
            opacity: m.opacity,
            boxShadow: `0 0 ${m.size * 3}px rgba(200,168,75,${m.opacity * 1.4})`,
            animation: `comodex-mote-drift ${m.duration}s ease-in-out ${m.delay}s infinite`,
            ['--mote-drift']: `${m.drift}px`,
          }}
        />
      ))}
      <style>{`
        @keyframes comodex-mote-drift {
          0%   { transform: translate(0, 0)        scale(1);   opacity: 0; }
          15%  {                                                opacity: 1; }
          50%  { transform: translate(var(--mote-drift), -36px) scale(1.2); }
          85%  {                                                opacity: 1; }
          100% { transform: translate(0, -72px)   scale(0.8); opacity: 0; }
        }
      `}</style>
    </div>
  )
}

// ── City silhouettes ─────────────────────────────────────────────────────
// One stylised SVG skyline per office. Pure geometric shapes, low opacity,
// rendered behind the desks for atmosphere. Each silhouette is ~600×80
// viewBox. The CSS preserveAspectRatio="none" lets it stretch to whatever
// the parent floor is wide.

function CitySilhouette({ cityKey }) {
  const silhouette = SKYLINES[cityKey] || SKYLINES.london
  return (
    <>
      {/* Drifting cloud band behind the silhouette — slow horizontal scroll */}
      <div
        className="absolute left-0 right-0 pointer-events-none overflow-hidden"
        style={{ bottom: 60, height: 24, opacity: 0.10 }}
      >
        <div
          className="absolute inset-y-0"
          style={{
            width: '180%',
            animation: 'comodex-cloud-drift 90s linear infinite',
          }}
        >
          <svg viewBox="0 0 1200 30" preserveAspectRatio="none" className="w-full h-full">
            {/* A few stylised cloud puffs spread across — ellipse stacks */}
            <g fill="#C8A84B">
              <ellipse cx="80"   cy="18" rx="50" ry="6" />
              <ellipse cx="120"  cy="14" rx="35" ry="5" />
              <ellipse cx="260"  cy="20" rx="40" ry="5" />
              <ellipse cx="290"  cy="16" rx="25" ry="4" />
              <ellipse cx="430"  cy="18" rx="55" ry="6" />
              <ellipse cx="600"  cy="14" rx="42" ry="5" />
              <ellipse cx="780"  cy="20" rx="48" ry="6" />
              <ellipse cx="950"  cy="16" rx="38" ry="5" />
              <ellipse cx="1100" cy="18" rx="45" ry="6" />
            </g>
          </svg>
        </div>
      </div>
      <div
        className="absolute left-0 right-0 bottom-3 pointer-events-none"
        style={{ height: 70, opacity: 0.18 }}
      >
        <svg
          viewBox="0 0 600 80"
          preserveAspectRatio="none"
          className="w-full h-full"
        >
          {silhouette}
        </svg>
      </div>
    </>
  )
}

// All paths use #C8A84B (gold) with low opacity layered for atmosphere.
const SKYLINES = {
  london: (
    <g fill="#C8A84B">
      {/* Distant low rooftops */}
      <rect x="0"   y="60" width="600" height="20" />
      {/* Bridge arches (suggested) */}
      <path d="M 30 70 Q 60 50 90 70 Z" />
      <path d="M 90 70 Q 120 50 150 70 Z" />
      {/* Clock tower — tall thin rectangle with pointed top */}
      <rect x="200" y="20" width="14" height="50" />
      <polygon points="197,20 217,20 207,8" />
      {/* Parliament-ish long building with crenellation */}
      <rect x="220" y="40" width="100" height="30" />
      <rect x="222" y="36" width="6" height="6" />
      <rect x="232" y="36" width="6" height="6" />
      <rect x="242" y="36" width="6" height="6" />
      <rect x="252" y="36" width="6" height="6" />
      <rect x="262" y="36" width="6" height="6" />
      <rect x="272" y="36" width="6" height="6" />
      <rect x="282" y="36" width="6" height="6" />
      <rect x="292" y="36" width="6" height="6" />
      <rect x="302" y="36" width="6" height="6" />
      <rect x="312" y="36" width="6" height="6" />
      {/* Pyramid skyscraper */}
      <polygon points="380,70 410,12 440,70" />
      {/* Eye / ferris wheel */}
      <circle cx="500" cy="40" r="22" stroke="#C8A84B" strokeWidth="2" fill="none" />
      <line x1="478" y1="40" x2="522" y2="40" stroke="#C8A84B" strokeWidth="1" />
      <line x1="500" y1="18" x2="500" y2="62" stroke="#C8A84B" strokeWidth="1" />
      {/* Anchor mast */}
      <line x1="500" y1="62" x2="500" y2="78" stroke="#C8A84B" strokeWidth="2" />
    </g>
  ),
  newyork: (
    <g fill="#C8A84B">
      <rect x="0" y="55" width="600" height="25" />
      {/* Generic skyscrapers */}
      <rect x="20"  y="40" width="30" height="30" />
      <rect x="55"  y="30" width="22" height="40" />
      <rect x="82"  y="45" width="26" height="25" />
      {/* Stepped tall tower */}
      <rect x="160" y="14" width="36" height="56" />
      <rect x="166" y="6"  width="24" height="10" />
      <rect x="172" y="0"  width="12" height="6" />
      <line x1="178" y1="-2" x2="178" y2="-12" stroke="#C8A84B" strokeWidth="2" />
      {/* Peaked spire tower */}
      <rect x="240" y="22" width="24" height="48" />
      <polygon points="240,22 264,22 252,5" />
      <line x1="252" y1="5" x2="252" y2="-8" stroke="#C8A84B" strokeWidth="1.5" />
      {/* Mid skyscrapers */}
      <rect x="290" y="34" width="20" height="36" />
      <rect x="316" y="42" width="18" height="28" />
      <rect x="340" y="28" width="24" height="42" />
      {/* Twin glass towers */}
      <rect x="400" y="18" width="22" height="52" />
      <rect x="426" y="18" width="22" height="52" />
      {/* Right side mid */}
      <rect x="470" y="38" width="20" height="32" />
      <rect x="495" y="32" width="22" height="38" />
      <rect x="522" y="46" width="18" height="24" />
      <rect x="546" y="40" width="24" height="30" />
      <rect x="575" y="48" width="22" height="22" />
    </g>
  ),
  geneva: (
    <g fill="#C8A84B">
      {/* Mountain ridges in back — softer, layered */}
      <polygon points="0,60 80,18 160,55 240,22 340,52 440,30 520,55 600,32 600,80 0,80" opacity="0.55" />
      <polygon points="0,68 100,40 200,62 300,42 400,60 500,46 600,58 600,80 0,80" opacity="0.85" />
      {/* Lake reflection line */}
      <rect x="0" y="68" width="600" height="2" opacity="0.7" />
      {/* Jet d'eau — single tall thin water plume */}
      <rect x="278" y="14" width="3" height="54" />
      <ellipse cx="279" cy="12" rx="6" ry="4" />
      {/* Low old-town buildings */}
      <rect x="80"  y="56" width="14" height="14" />
      <polygon points="80,56 94,56 87,49" />
      <rect x="100" y="58" width="12" height="12" />
      <rect x="116" y="54" width="16" height="16" />
      <polygon points="116,54 132,54 124,46" />
      {/* Cathedral — small pointed tower */}
      <rect x="346" y="40" width="10" height="28" />
      <polygon points="343,40 359,40 351,28" />
      {/* More old-town */}
      <rect x="380" y="58" width="14" height="12" />
      <rect x="398" y="56" width="14" height="14" />
      <polygon points="398,56 412,56 405,49" />
      <rect x="416" y="58" width="12" height="12" />
    </g>
  ),
  houston: (
    <g fill="#C8A84B">
      {/* Low sprawl */}
      <rect x="0" y="60" width="600" height="20" />
      {/* Refinery tanks */}
      <rect x="20"  y="55" width="18" height="14" rx="2" />
      <rect x="42"  y="58" width="14" height="11" rx="2" />
      <rect x="60"  y="54" width="20" height="16" rx="3" />
      <rect x="84"  y="57" width="16" height="13" rx="2" />
      {/* Oil derricks — triangle towers */}
      <polygon points="130,68 138,40 146,68" />
      <line x1="134" y1="55" x2="142" y2="55" stroke="#C8A84B" strokeWidth="1.5" />
      <line x1="133" y1="48" x2="143" y2="48" stroke="#C8A84B" strokeWidth="1.5" />
      <polygon points="170,68 178,38 186,68" />
      <line x1="174" y1="55" x2="182" y2="55" stroke="#C8A84B" strokeWidth="1.5" />
      <polygon points="220,68 230,30 240,68" />
      <line x1="224" y1="55" x2="236" y2="55" stroke="#C8A84B" strokeWidth="1.5" />
      <line x1="223" y1="46" x2="237" y2="46" stroke="#C8A84B" strokeWidth="1.5" />
      <line x1="222" y1="38" x2="238" y2="38" stroke="#C8A84B" strokeWidth="1.5" />
      {/* Gas flare with flame */}
      <rect x="280" y="28" width="3" height="40" />
      <path d="M 281 26 Q 284 18 281 12 Q 278 18 281 26 Z" />
      {/* Downtown towers */}
      <rect x="350" y="32" width="20" height="38" />
      <rect x="375" y="22" width="22" height="48" />
      <rect x="402" y="36" width="18" height="34" />
      <rect x="425" y="28" width="24" height="42" />
      <rect x="453" y="38" width="20" height="32" />
      {/* More tanks far right */}
      <rect x="500" y="56" width="18" height="14" rx="2" />
      <rect x="522" y="58" width="14" height="11" rx="2" />
      <rect x="540" y="55" width="20" height="15" rx="3" />
      <rect x="565" y="58" width="16" height="13" rx="2" />
    </g>
  ),
  singapore: (
    <g fill="#C8A84B">
      <rect x="0" y="60" width="600" height="20" />
      {/* Bay water */}
      <rect x="0" y="68" width="600" height="2" opacity="0.6" />
      {/* Marina-Bay-style: 3 towers connected at top by curved deck */}
      <rect x="180" y="20" width="14" height="50" />
      <rect x="220" y="20" width="14" height="50" />
      <rect x="260" y="20" width="14" height="50" />
      <path d="M 175 20 Q 230 6 280 20 Q 240 14 175 20 Z" />
      {/* Supertrees — mushroom silhouettes */}
      <rect x="60"  y="42" width="3" height="28" />
      <ellipse cx="61.5" cy="42" rx="9" ry="6" />
      <rect x="80"  y="46" width="3" height="24" />
      <ellipse cx="81.5" cy="46" rx="7" ry="5" />
      <rect x="100" y="40" width="3" height="30" />
      <ellipse cx="101.5" cy="40" rx="10" ry="7" />
      <rect x="120" y="44" width="3" height="26" />
      <ellipse cx="121.5" cy="44" rx="8" ry="5" />
      {/* Ferris wheel — tall observation */}
      <circle cx="340" cy="34" r="20" stroke="#C8A84B" strokeWidth="2" fill="none" />
      <line x1="340" y1="14" x2="340" y2="54" stroke="#C8A84B" strokeWidth="1" />
      <line x1="320" y1="34" x2="360" y2="34" stroke="#C8A84B" strokeWidth="1" />
      <line x1="340" y1="54" x2="340" y2="78" stroke="#C8A84B" strokeWidth="2" />
      {/* Right-side towers */}
      <rect x="400" y="28" width="20" height="42" />
      <rect x="424" y="22" width="22" height="48" />
      <rect x="450" y="32" width="20" height="38" />
      <rect x="478" y="26" width="22" height="44" />
      <rect x="506" y="36" width="18" height="34" />
      <rect x="530" y="30" width="22" height="40" />
      <rect x="558" y="40" width="20" height="30" />
    </g>
  ),
  dubai: (
    <g fill="#C8A84B">
      <rect x="0" y="60" width="600" height="20" />
      {/* Sand horizon shadow */}
      <rect x="0" y="68" width="600" height="2" opacity="0.5" />
      {/* Small low buildings + domes */}
      <rect x="20" y="58" width="16" height="12" />
      <ellipse cx="44"  cy="58" rx="9" ry="7" />
      <rect x="58" y="58" width="14" height="12" />
      <ellipse cx="84"  cy="56" rx="11" ry="9" />
      <rect x="100" y="58" width="18" height="12" />
      {/* Twisted skyscrapers */}
      <rect x="160" y="34" width="22" height="36" />
      <rect x="186" y="26" width="22" height="44" />
      <rect x="212" y="36" width="20" height="34" />
      {/* Burj-style ultra-tall thin spire */}
      <polygon points="296,70 300,2 304,70" />
      <line x1="300" y1="2" x2="300" y2="-12" stroke="#C8A84B" strokeWidth="1.5" />
      {/* Mid towers */}
      <rect x="360" y="22" width="22" height="48" />
      <rect x="386" y="32" width="22" height="38" />
      <rect x="412" y="18" width="22" height="52" />
      <polygon points="412,18 434,18 423,8" />
      <rect x="438" y="34" width="22" height="36" />
      {/* Domed building */}
      <rect x="470" y="50" width="28" height="20" />
      <ellipse cx="484" cy="50" rx="14" ry="10" />
      {/* Low buildings far right */}
      <rect x="510" y="56" width="14" height="14" />
      <ellipse cx="535" cy="58" rx="9" ry="7" />
      <rect x="552" y="58" width="14" height="12" />
      <rect x="570" y="56" width="20" height="14" />
    </g>
  ),
}

// ── Empty desk ─────────────────────────────────────────────────────────────
function EmptyDesk({ onClick }) {
  return (
    <button
      onClick={onClick}
      className="flex-shrink-0 relative group focus:outline-none"
      style={{ width: 92 }}
    >
      {/* Dimmed monitor */}
      <div className="relative mx-auto" style={{ width: 72, height: 48 }}>
        <svg viewBox="0 0 72 48" width={72} height={48} className="block">
          <rect
            x="1" y="1" width="70" height="40" rx="3.5"
            fill="#0A0E1A"
            stroke="#1a1f2e"
            strokeDasharray="3 2"
            strokeWidth="1"
          />
          <text
            x="36" y="24"
            textAnchor="middle"
            dominantBaseline="middle"
            fill="#4a5568"
            fontSize="14"
          >
            +
          </text>
          <rect x="32" y="41" width="8" height="3" fill="#1a1f2e" />
          <rect x="22" y="44" width="28" height="2" rx="1" fill="#13192a" />
        </svg>
      </div>
      {/* Desk top */}
      <div
        className="mx-auto"
        style={{
          width: 88,
          height: 4,
          marginTop: -1,
          background: '#0d1220',
          borderRadius: 2,
        }}
      />
      {/* Empty seat outline */}
      <div
        className="mx-auto mt-2 rounded-full opacity-30 group-hover:opacity-60 transition-opacity"
        style={{
          width: 38,
          height: 38,
          border: '1px dashed #4a5568',
        }}
      />
      <div className="mx-auto mt-0.5 rounded-sm" style={{ width: 24, height: 4, background: '#13192a' }} />
      <div className="mt-1 text-center text-[10px] text-[#4a5568] group-hover:text-[#A07D18] transition-colors">
        Hire
      </div>
    </button>
  )
}
