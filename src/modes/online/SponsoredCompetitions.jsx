// SponsoredCompetitions — brand-backed featured contests with real prizes.
//
// Card data: reads MOCK_SPONSORED, or a Supabase select on
// `sponsored_templates` when that table has rows (see OnlineCompetitiveMode).
//
// Joining: "Join for free" calls onJoin(item), which the parent turns into
// a real leagueApi.createLeague() call — a persisted Supabase league +
// membership, same as CreateLeague.jsx. It is NOT yet a shared instance all
// joiners of the same template land in together; see the comment on
// handleSponsoredJoin in OnlineCompetitiveMode.jsx for what's missing there.
//
// Real-world sponsors (Bloomberg, IG, ICE, etc.) come via a separate
// product/legal track. The UI shouldn't block on that — we ship the
// surface with believable mocks now.

import React from 'react'
import { motion } from 'framer-motion'
import { FORMAT_LABEL } from '../competitions/scenarios/index.js'
import {
  gold, surface, text as ink, type as type_, cls, motion as mo,
} from '../../styles/tokens.js'

function PrizeChip({ text, accent }) {
  return (
    <div
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium"
      style={{
        background: accent + '15',
        border: `1px solid ${accent}55`,
        color: accent,
      }}
    >
      <span>🏆</span>
      <span>{text}</span>
    </div>
  )
}

function SponsoredCard({ item, i, onJoin, isJoining, error }) {
  const accent = item.sponsor.accent
  const fillPct = Math.min(100, (item.members_joined / item.cap) * 100)
  return (
    <motion.div
      {...mo.stagger(i)}
      whileHover={{ y: -4 }}
      className="rounded-3xl overflow-hidden transition-all duration-300"
      style={{
        background: `linear-gradient(165deg, ${surface.warm} 0%, ${surface.raised} 100%)`,
        border: `1px solid ${accent}55`,
        boxShadow: `0 20px 50px -28px ${accent}40`,
      }}
      onMouseEnter={e => (e.currentTarget.style.borderColor = accent)}
      onMouseLeave={e => (e.currentTarget.style.borderColor = accent + '55')}
    >
      {/* Sponsor strip */}
      <div
        className="px-6 py-3 flex items-center justify-between"
        style={{
          background: accent + '12',
          borderBottom: `1px solid ${accent}33`,
        }}
      >
        <div className="flex items-center gap-2.5">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center"
            style={{
              background: accent,
              color: '#fff',
              fontWeight: 700,
              fontSize: 12,
              fontFamily: type_.mono,
              letterSpacing: '-0.02em',
            }}
          >
            {item.sponsor.logo_text}
          </div>
          <div>
            <div
              style={{
                color: accent,
                fontSize: 10,
                fontWeight: 600,
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
                lineHeight: 1,
              }}
            >
              Curated by
            </div>
            <div style={{ color: ink.hi, fontSize: 13, fontWeight: 600, marginTop: 2 }}>
              {item.sponsor.name}
            </div>
          </div>
        </div>
        <PrizeChip text={item.prize} accent={accent} />
      </div>

      {/* Body */}
      <div className="px-6 pt-6 pb-7">
        <div className="flex items-center gap-2 mb-3">
          <span
            className="px-2 py-0.5 rounded-full text-[11px] font-medium"
            style={{
              color: ink.hi,
              background: surface.deep,
              border: `1px solid ${surface.borderHi}`,
            }}
          >
            {FORMAT_LABEL[item.format]}
          </span>
          <span
            className="text-[11px]"
            style={{ color: ink.faint, fontFamily: type_.mono }}
          >
            {item.duration_days}d
          </span>
        </div>

        <h3
          className="mb-3"
          style={{
            color: ink.hi,
            fontFamily: type_.serif,
            fontSize: 'clamp(1.4rem, 3vw, 1.75rem)',
            fontWeight: 500,
            lineHeight: 1.15,
            letterSpacing: '-0.01em',
          }}
        >
          {item.name}
        </h3>

        <p
          className="mb-5"
          style={{ color: ink.body, fontSize: 14, lineHeight: 1.55 }}
        >
          {item.blurb}
        </p>

        {/* Fill bar */}
        <div className="mb-2 flex items-baseline justify-between text-[11px]" style={{ color: ink.faint, fontFamily: type_.mono }}>
          <span>{item.members_joined.toLocaleString('en-US')} / {item.cap.toLocaleString('en-US')} joined</span>
          <span>
            {item.starts_in_days === 0
              ? 'Starts today'
              : `Starts in ${item.starts_in_days}d`}
          </span>
        </div>
        <div className="h-1.5 rounded-full overflow-hidden mb-6" style={{ background: surface.border }}>
          <motion.div
            className="h-full"
            initial={{ width: 0 }}
            animate={{ width: `${fillPct}%` }}
            transition={{ duration: 0.7 }}
            style={{
              background: `linear-gradient(90deg, ${accent} 0%, ${gold.warm} 100%)`,
            }}
          />
        </div>

        <motion.button
          onClick={() => onJoin(item)}
          disabled={isJoining}
          whileHover={isJoining ? {} : { scale: 1.01 }}
          whileTap={isJoining ? {} : { scale: 0.97 }}
          className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full font-semibold text-[15px] transition-all duration-200"
          style={{
            background: accent,
            color: '#fff',
            border: 'none',
            boxShadow: `0 8px 24px -6px ${accent}66`,
            opacity: isJoining ? 0.7 : 1,
            cursor: isJoining ? 'wait' : 'pointer',
          }}
        >
          {isJoining ? 'Joining…' : 'Join for free →'}
        </motion.button>
        {error && (
          <p className="mt-3 text-[12px]" style={{ color: '#F87171' }}>
            {error}
          </p>
        )}
      </div>
    </motion.div>
  )
}

export default function SponsoredCompetitions({ sponsored, onCancel, onJoin, joiningId = null, joinError = null }) {
  return (
    <div className={cls.page}>
      <div className="max-w-5xl mx-auto px-5 sm:px-8 py-8 sm:py-12">
        {/* Top nav */}
        <div className="flex items-center justify-between mb-10">
          <motion.button
            onClick={onCancel}
            whileHover={{ x: -3 }}
            className="text-[14px] font-medium flex items-center gap-2"
            style={{ color: ink.muted }}
            onMouseEnter={e => (e.currentTarget.style.color = gold.warm)}
            onMouseLeave={e => (e.currentTarget.style.color = ink.muted)}
          >
            <span>←</span> Online competitive
          </motion.button>
          <div className={cls.ceremonialLabel}>COmodex</div>
        </div>

        {/* Hero */}
        <motion.header {...mo.fadeUp} className="mb-10">
          <div
            className="mb-3 flex items-center gap-2.5"
            style={{ color: '#F97316', fontSize: 12, letterSpacing: '0.04em', fontWeight: 500 }}
          >
            <span>🏆</span>
            <span>Society-curated · real prizes</span>
          </div>
          <h1
            className="mb-4"
            style={{
              color: gold.base,
              fontFamily: type_.serif,
              fontSize: 'clamp(2.4rem, 6vw, 3.4rem)',
              fontWeight: 500,
              lineHeight: 1.05,
              letterSpacing: '-0.02em',
            }}
          >
            Featured competitions
          </h1>
          <p
            className="max-w-2xl"
            style={{ color: ink.body, fontSize: 16, lineHeight: 1.55 }}
          >
            Featured weekly contests backed by industry sponsors. Trade
            against everyone, win something real.
          </p>
        </motion.header>

        {/* Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {sponsored.map((item, i) => (
            <SponsoredCard
              key={item.id}
              item={item}
              i={i}
              onJoin={onJoin}
              isJoining={joiningId === item.id}
              error={joinError?.id === item.id ? joinError.message : null}
            />
          ))}
        </div>

        {/* Footer note */}
        <div
          className="mt-12 text-center text-[12px] italic"
          style={{ color: ink.ghost, fontFamily: type_.serif }}
        >
          Prizes are administered by the curating society. By joining you
          agree to share your final equity and display name with that partner.
        </div>
      </div>
    </div>
  )
}
