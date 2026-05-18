// MainMenu.jsx
// First page of the app. Two doors: Quick Life (snackable) and Career Mode
// (the umbrella for solo career + Leagues — surfaced
// inside CareerHub.jsx).

import React from 'react'
import CharacterAvatar from './shared/CharacterAvatar.jsx'
import TraderTierBadge from './shared/TraderTierBadge.jsx'
import { useAuth } from '../state/authContext.jsx'
import { loadLifetimeMeta, unlockedBadgeIds } from '../modes/competitions/competitionMeta.js'

export default function MainMenu({
  profile,
  onEditProfile,
  onTycoon,
  onCareerHub,
  onCompetitions,
}) {
  const { user, signOut } = useAuth()
  const competitionsLifetime = loadLifetimeMeta()
  const badgeCount = unlockedBadgeIds(competitionsLifetime).length
  return (
    <div className="min-h-screen flex flex-col items-center p-6 bg-bg-primary">
      {/* Title */}
      <div className="mt-16 text-cinema font-semibold text-gold tracking-tight mb-1">CommodEx</div>
      <div className="text-data text-text-secondary mb-8 mono">Commodity Trading</div>

      {/* Player profile card — the avatar that follows you across every mode */}
      {profile && (
        <button
          onClick={onEditProfile}
          className="mb-12 group flex items-center gap-3 px-4 py-2 rounded-2xl border border-[#2D3748] hover:border-[#C8A84B]/50 bg-[#0D1220] transition-colors"
          title="Edit profile"
        >
          {profile.appearance ? (
            <CharacterAvatar
              appearance={profile.appearance}
              style={profile.style}
              size={56}
            />
          ) : (
            <div className="w-14 h-14 rounded-full bg-[#1A1F2E] border border-[#C8A84B]/30 flex items-center justify-center text-base font-serif text-[#C8A84B]"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
              {(profile.name || '·').slice(0, 2).toUpperCase()}
            </div>
          )}
          <div className="text-left">
            <div className="text-[15px] text-[#F7FAFC] font-serif leading-tight" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
              {profile.name}
            </div>
            <div className="text-[10px] text-[#8899AA] tracking-wider uppercase">
              {profile.traderType || 'Trader'} · OVR {profile.overallRating || '—'}
              {badgeCount > 0 && (
                <>
                  <span className="mx-1.5 text-[#2D3748]">·</span>
                  <span className="text-[#C8A84B]">{badgeCount}/8 badges</span>
                </>
              )}
            </div>
          </div>
          <div className="ml-2"><TraderTierBadge size="md" showProgress={true} /></div>
          <div className="text-[10px] text-[#8899AA] group-hover:text-[#C8A84B] transition-colors ml-2">Edit</div>
        </button>
      )}

      {/* Top-level doors */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-4xl w-full">
        {/* RUN A FIRM — the tycoon mode, gold-accented headline */}
        {onTycoon && (
          <button
            onClick={onTycoon}
            className="card p-7 text-left flex flex-col gap-2 transition-all border-2 border-[#C8A84B]/40 hover:border-[#C8A84B] hover:translate-y-[-2px]"
          >
            <div
              className="font-serif text-2xl text-[#C8A84B]"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              Run a Firm
            </div>
            <div className="text-[12px] text-text-secondary leading-snug">
              Build a commodity desk. Hire traders. Watch the money tick.
            </div>
            <div className="text-[10px] text-[#C8A84B]/60 uppercase tracking-widest mt-3">
              Open the desk →
            </div>
          </button>
        )}

        {/* CAREER MODE — umbrella entry */}
        {onCareerHub && (
          <button
            onClick={onCareerHub}
            className="card p-7 text-left flex flex-col gap-2 transition-all hover:border-[#C8A84B]/50 hover:translate-y-[-2px]"
          >
            <div
              className="font-serif text-2xl"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              Career Mode
            </div>
            <div className="text-[12px] text-text-secondary leading-snug">
              The long-form career. Solo, against the world, or with friends.
            </div>
            <div className="text-[10px] text-[#C8A84B]/60 uppercase tracking-widest mt-3">
              Continue →
            </div>
          </button>
        )}

        {/* COMPETITIONS — short-form open contests */}
        {onCompetitions && (
          <button
            onClick={onCompetitions}
            className="card p-7 text-left flex flex-col gap-2 transition-all hover:border-[#C8A84B]/50 hover:translate-y-[-2px]"
          >
            <div
              className="font-serif text-2xl"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              Competitions
            </div>
            <div className="text-[12px] text-text-secondary leading-snug">
              Weekly themed contests. Fresh $50k. Different rules each format.
            </div>
            <div className="text-[10px] text-[#C8A84B]/60 uppercase tracking-widest mt-3">
              Pick your fight →
            </div>
          </button>
        )}
      </div>

      {/* Auth footer — small, deliberately understated. */}
      <div className="mt-12 flex items-center gap-3 text-[10px] tracking-[0.18em] uppercase font-mono text-[#4A5568]">
        {user?.email && <span className="lowercase tracking-normal text-[#8899AA] normal-case">{user.email}</span>}
        <button
          onClick={() => signOut()}
          className="hover:text-[#C8A84B] transition-colors"
        >
          Sign out
        </button>
      </div>
    </div>
  )
}
