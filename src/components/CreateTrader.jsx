// CreateTrader.jsx — the three-step career onboarding flow: Identity ->
// Character -> Preview. Pixel-matched to the "Choose Your Trader" design
// handoff. Replaces the old baked-screenshot CharacterCreation.jsx +
// CharacterStudio.jsx pair; the studio's wardrobe/drawer chrome is gone
// with it since a preset IS the complete physical appearance.
//
// Behaviour rules preserved from the handoff:
//  - Hero grounding: the PNG's alpha channel is scanned on load to find the
//    sole line (lowest opaque row) and the figure's horizontal centre
//    (renders are framed inconsistently) so the shadow/reflection sit on
//    the feet and the figure is centred in its frame. Cached per id.
//  - Hero crossfade on selection change; signature/TRADER ID never wrap.

import React, { useEffect, useMemo, useRef, useState } from 'react'
import useFillScale, { CANVAS_W, CANVAS_H } from './shared/useFillScale.js'
import { entries, count, getEntry } from '../data/characterCatalog.js'
import { useCharacterConfig, setCharacter, setGender, resetCharacter, toAppearancePayload } from '../state/characterState.js'
import { NATIONS } from '../data/nations.js'
import { CITIES } from '../data/cities.js'
import { defaultFirmForCity } from '../data/firms.js'
import { sfx } from '../utils/sound.js'

export const START_CITY = 'GENEVA'
const PAGE_SIZE = 12

const SERIF = "'Playfair Display', Georgia, serif"
const SANS = "'Inter', -apple-system, sans-serif"
const MONO = "'JetBrains Mono', ui-monospace, monospace"
const SCRIPT = "'Mrs Saint Delafield', cursive"

const GOLD = '#C9A063'
const GOLD_BRIGHT = '#E4C078'
const GOLD_DEEP = '#9A7A4C'
const INK = {
  ground: '#0B0A09', cardTop: '#14110D', cardBot: '#0D0B09',
  edgeA: '#2A241C', edgeB: '#2E2921', edgeC: '#3A3226',
  hairline: 'rgba(201,160,99,0.18)',
  txtHi: '#F1ECE2', txtBody: '#EDE8DE', txtDim: '#B4B4B2', txtFaint: '#8E8B86', txtGhost: '#6E6B66', txtWhisper: '#5A5348',
}

function flagOf(code) {
  try { return String.fromCodePoint(...[...code.toUpperCase()].map(c => 127397 + c.charCodeAt(0))) }
  catch { return '' }
}

// Scan a fully-loaded <img>'s alpha channel: the lowest opaque row (sole
// line — the PNG has blank padding below the shoes) and the figure's
// horizontal extent (its centre offset from the image centre, as a
// fraction of width — every render is cropped a little differently).
function measureFootPad(el, cache) {
  const id = (el.getAttribute('src') || '').match(/(M|F)\d\d/)
  const key = id ? id[0] : el.getAttribute('src') || ''
  if (cache.current.has(key)) return cache.current.get(key)
  try {
    const w = el.naturalWidth, h = el.naturalHeight
    if (!w || !h) return null
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h
    const ctx = cv.getContext('2d'); ctx.drawImage(el, 0, 0)
    const d = ctx.getImageData(0, 0, w, h).data
    const x0 = Math.round(w * 0.2), x1 = Math.round(w * 0.8)
    let last = h - 1
    outer: for (let y = h - 1; y >= 0; y--) {
      for (let x = x0; x < x1; x += 2) if (d[(y * w + x) * 4 + 3] > 40) { last = y; break outer }
    }
    let L = w, R = 0
    for (let y = 0; y < h; y += 3) for (let x = 0; x < w; x += 2) {
      if (d[(y * w + x) * 4 + 3] > 40) { if (x < L) L = x; if (x > R) R = x }
    }
    const figCx = R > L ? ((L + R) / 2) / w - 0.5 : 0
    const footPad = (h - 1 - last) / h
    const result = { footPad, figCx }
    cache.current.set(key, result)
    return result
  } catch { return null }
}

function genderChipStyle(active) {
  return {
    flex: 1, padding: '10px 0', cursor: 'pointer', fontFamily: SANS, fontSize: 12, fontWeight: 600,
    border: `1px solid ${active ? GOLD : INK.edgeC}`, background: active ? 'rgba(201,160,99,0.12)' : 'transparent',
    color: active ? GOLD_BRIGHT : INK.txtFaint,
  }
}

// ─── Top / bottom chrome ─────────────────────────────────────────────────
function TopBar({ crumb, initials }) {
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 58, borderBottom: `1px solid ${INK.edgeB}`,
      display: 'flex', alignItems: 'center', padding: '0 30px', gap: 20, background: INK.ground, zIndex: 5 }}>
      <button onClick={() => { sfx.click(); window.dispatchEvent(new CustomEvent('commodex:settings')) }}
        style={{ background: 'transparent', border: 'none', fontSize: 17, color: INK.txtFaint, cursor: 'pointer' }}>☰</button>
      <span style={{ fontSize: 15, color: INK.txtFaint }}>⌂</span>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginLeft: 8 }}>
        <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.22em', color: INK.txtGhost }}>CAREER</span>
        <span style={{ fontSize: 10, color: INK.edgeC }}>❯</span>
        <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.22em', color: INK.txtGhost }}>CREATE TRADER</span>
        <span style={{ fontSize: 10, color: INK.edgeC }}>❯</span>
        <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.22em', color: GOLD_BRIGHT }}>{crumb}</span>
      </div>
      <div style={{ flex: 1, textAlign: 'center', fontFamily: SERIF, fontSize: 17, fontWeight: 600, letterSpacing: '0.3em', color: INK.txtBody }}>COMMODEX</div>
      <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.2em', color: INK.txtGhost }}>SEASON 1 · GENEVA</span>
      <div style={{ width: 32, height: 32, borderRadius: '50%', border: `1px solid ${INK.edgeC}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, color: GOLD }}>{initials}</div>
    </div>
  )
}

function BottomBar({ deskCityUpper, deskCountryUpper, deskFirmUpper, verTag }) {
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 56, borderTop: `1px solid ${INK.edgeB}`,
      display: 'flex', alignItems: 'center', padding: '0 30px', justifyContent: 'space-between', background: INK.ground }}>
      <div style={{ display: 'flex', gap: 14, fontSize: 10, fontWeight: 700, letterSpacing: '0.16em', color: INK.txtFaint }}>
        <span>{deskCityUpper}</span><span style={{ color: INK.edgeC }}>|</span>
        <span>{deskCountryUpper}</span><span style={{ color: INK.edgeC }}>|</span>
        <span style={{ color: INK.txtGhost }}>{deskFirmUpper}</span>
      </div>
      <div style={{ display: 'flex', gap: 14, fontSize: 10, fontWeight: 700, letterSpacing: '0.16em', color: INK.txtFaint }}>
        <span>CAREER MODE</span><span style={{ color: INK.edgeC }}>|</span><span>{verTag}</span>
      </div>
    </div>
  )
}

function StepRail({ step, reachableNext, onPick, onBack, backLabel }) {
  const STEPS = [['01', 'STEP ONE', 'IDENTITY'], ['02', 'STEP TWO', 'CHARACTER'], ['03', 'STEP THREE', 'PREVIEW']]
  return (
    <div style={{ position: 'absolute', left: 30, top: 88, width: 150, bottom: 80,
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div style={{ position: 'absolute', left: '50%', top: 34, bottom: 34, width: 1, transform: 'translateX(-50%)',
          background: 'linear-gradient(180deg,rgba(201,160,99,0.55),rgba(201,160,99,0.12) 50%,rgba(201,160,99,0.55))' }} />
        {STEPS.map(([num, kicker, label], i) => {
          const on = i === step, done = i < step
          const reachable = i <= step || (i === step + 1 && reachableNext)
          const ringCol = on ? GOLD_BRIGHT : done ? 'rgba(201,160,99,0.7)' : INK.edgeB
          const fill = on ? 'linear-gradient(180deg,#C9A063,#E4C078)' : done ? 'rgba(201,160,99,0.08)' : '#0E0C0A'
          const glow = on ? '0 0 30px rgba(228,192,120,0.35), inset 0 1px 0 rgba(255,255,255,0.35)' : 'none'
          const numCol = on ? INK.ground : done ? GOLD : INK.txtWhisper
          const labelCol = on ? GOLD_BRIGHT : done ? INK.txtDim : INK.txtGhost
          return (
            <React.Fragment key={num}>
              <div onClick={() => reachable && onPick(i)} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center',
                position: 'relative', zIndex: 1, cursor: reachable ? 'pointer' : 'default' }}>
                <div style={{ position: 'relative', width: 68, height: 68 }}>
                  {on && (
                    <>
                      <div style={{ position: 'absolute', inset: -9, borderRadius: '50%', border: '1px solid rgba(228,192,120,0.28)',
                        animation: 'cyt-ring 3.2s ease-in-out infinite' }} />
                      <div style={{ position: 'absolute', inset: -22, borderRadius: '50%',
                        background: 'radial-gradient(circle,rgba(228,192,120,0.16),transparent 70%)', pointerEvents: 'none' }} />
                    </>
                  )}
                  <div style={{ width: 68, height: 68, borderRadius: '50%', border: `1px solid ${ringCol}`, background: fill, boxShadow: glow,
                    display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <span style={{ fontFamily: SERIF, fontSize: 22, letterSpacing: '0.04em', color: numCol }}>{done ? '✓' : num}</span>
                  </div>
                </div>
                <span style={{ fontSize: 7.5, fontWeight: 600, letterSpacing: '0.3em', color: INK.txtWhisper, marginTop: 12 }}>{kicker}</span>
                <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.18em', color: labelCol, marginTop: 4 }}>{label}</span>
              </div>
              {i < STEPS.length - 1 && <div style={{ height: 58 }} />}
            </React.Fragment>
          )
        })}
      </div>
      <div onClick={onBack} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, display: 'flex', alignItems: 'center',
        justifyContent: 'center', gap: 8, color: INK.txtGhost, fontSize: 10, fontWeight: 600, letterSpacing: '0.14em',
        cursor: 'pointer', padding: '14px 0' }}>← {backLabel}</div>
    </div>
  )
}

// Ambient stage FX — light sweep + drifting gold dust. Built once so the
// animation state (CSS keyframes) survives re-renders.
function StageFx() {
  const dust = useMemo(() => Array.from({ length: 14 }, (_, i) => ({
    left: (18 + (i * 61) % 64) + '%', bottom: (12 + (i * 37) % 40) + '%',
    size: (i % 3 ? 2 : 3), dur: 9 + (i % 5) * 1.7, delay: -(i * 1.3),
  })), [])
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none' }}>
      <div style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: '26%',
        background: 'linear-gradient(90deg,transparent,rgba(228,192,120,0.055),transparent)',
        animation: 'cyt-sweep 11s ease-in-out infinite' }} />
      {dust.map((d, i) => (
        <div key={i} style={{ position: 'absolute', left: d.left, bottom: d.bottom, width: d.size, height: d.size,
          borderRadius: '50%', background: 'rgba(228,192,120,0.75)', filter: 'blur(0.4px)',
          animation: `cyt-dust ${d.dur}s linear ${d.delay}s infinite` }} />
      ))}
    </div>
  )
}

function Stage({ showHero, sel, idx, listLen, plateName, deskCityUpper, stageTag, imgRef, reflRef, shadowRef, heroWrapRef, onImgLoad, noArt, selectedId }) {
  return (
    <div style={{ position: 'absolute', left: 200, right: 460, top: 88, bottom: 80,
      backgroundImage: "url('/home/trader-select-bg.png')", backgroundSize: 'cover', backgroundPosition: 'center 30%',
      border: `1px solid ${INK.edgeB}`, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg,rgba(11,10,9,0.08) 0%,rgba(11,10,9,0.22) 62%,rgba(11,10,9,0.62) 100%)' }} />
      <div style={{ position: 'absolute', left: '50%', top: '-6%', width: '62%', height: '78%', transform: 'translateX(-50%)',
        background: 'radial-gradient(ellipse 50% 60% at 50% 0%,rgba(228,192,120,0.16),rgba(228,192,120,0.04) 55%,transparent 80%)', pointerEvents: 'none' }} />
      {showHero && <StageFx />}
      <div style={{ position: 'absolute', inset: 0, boxShadow: 'inset 0 0 120px rgba(0,0,0,0.75)', pointerEvents: 'none' }} />

      {/* Hero figure/reflection/shadow refs always mount so imgRef etc. are
          available the instant the player reaches step 1 — hidden via
          opacity while on step 0, matching the reference's simpler
          isCreate-only backdrop (no figure yet). */}
      <div style={{ position: 'absolute', left: '50%', top: '9%', bottom: '14%', width: '46%', transform: 'translateX(-50%)', overflow: 'hidden',
        opacity: showHero ? 1 : 0, pointerEvents: showHero ? 'auto' : 'none', transition: 'opacity 0.3s ease' }}>
        <img ref={reflRef} alt="" draggable="false" style={{ position: 'absolute', left: 0, width: '100%', pointerEvents: 'none',
          transform: 'scaleY(-1)', opacity: 0.22, filter: 'brightness(0.6) blur(1.5px)',
          WebkitMaskImage: 'linear-gradient(180deg,transparent 0%,#000 78%)', maskImage: 'linear-gradient(180deg,transparent 0%,#000 78%)' }} />
        <div ref={shadowRef} style={{ position: 'absolute', left: '50%', transform: 'translateX(-50%)',
          background: 'radial-gradient(ellipse 50% 50% at 50% 50%,rgba(0,0,0,0.85),rgba(0,0,0,0.45) 45%,transparent 78%)', pointerEvents: 'none' }} />
        <div ref={heroWrapRef} style={{ position: 'absolute', inset: 0, transition: 'opacity 0.42s ease,transform 0.5s cubic-bezier(.2,.7,.2,1)' }}>
          <img ref={imgRef} alt="" draggable="false" onLoad={onImgLoad}
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain', objectPosition: 'center bottom',
              pointerEvents: 'none', filter: 'brightness(0.86) contrast(1.06) saturate(0.92) sepia(0.14)' }} />
        </div>
        {noArt && (
          <div style={{ position: 'absolute', left: '50%', top: '44%', transform: 'translate(-50%,-50%)', textAlign: 'center', pointerEvents: 'none' }}>
            <div style={{ fontFamily: SERIF, fontSize: 15, letterSpacing: '0.22em', color: 'rgba(201,160,99,0.55)' }}>ART PENDING</div>
            <div style={{ fontSize: 10, letterSpacing: '0.14em', color: INK.txtGhost, marginTop: 6 }}>{selectedId}</div>
          </div>
        )}
      </div>

      {showHero && (
        <div style={{ position: 'absolute', left: '50%', bottom: 26, transform: 'translateX(-50%)', width: 360, textAlign: 'center', pointerEvents: 'none' }}>
          <div style={{ height: 1, background: 'linear-gradient(90deg,transparent,rgba(201,160,99,0.7),transparent)' }} />
          <div style={{ fontFamily: SERIF, fontSize: 26, fontWeight: 600, color: INK.txtBody, marginTop: 12, letterSpacing: '0.02em',
            textShadow: '0 2px 18px rgba(0,0,0,0.8)' }}>{plateName}</div>
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12, marginTop: 6 }}>
            <span style={{ fontFamily: MONO, fontSize: 10, letterSpacing: '0.16em', color: GOLD }}>{selectedId}</span>
            <span style={{ width: 3, height: 3, borderRadius: '50%', background: INK.edgeC }} />
            <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.22em', color: INK.txtFaint }}>GRADUATE · {deskCityUpper} DESK</span>
          </div>
          <div style={{ height: 1, background: 'linear-gradient(90deg,transparent,rgba(201,160,99,0.35),transparent)', marginTop: 12 }} />
        </div>
      )}

      <div style={{ position: 'absolute', left: 22, top: 20, display: 'flex', alignItems: 'center', gap: 10 }}>
        <span style={{ width: 6, height: 6, borderRadius: '50%', background: GOLD, boxShadow: '0 0 10px rgba(201,160,99,0.8)' }} />
        <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.22em', color: INK.txtFaint }}>LIVE PREVIEW</span>
      </div>
      {showHero && (
        <div style={{ position: 'absolute', right: 22, top: 20, fontFamily: MONO, fontSize: 10, letterSpacing: '0.14em', color: INK.txtGhost }}>{stageTag}</div>
      )}
    </div>
  )
}

// ─── Step 0 · Identity ───────────────────────────────────────────────────
function IdentityPanel({ first, last, onFirst, onLast, initialsRaw, autoInit, onInitials, N, natOpen, toggleNat,
  natQuery, onNatQuery, natList, onPickNat, idName, idCountry, initials, signature, sigSizeCard, onContinue }) {
  return (
    <div style={{ position: 'absolute', right: 30, top: 88, width: 404, bottom: 80, overflow: 'hidden',
      background: `linear-gradient(180deg,${INK.cardTop} 0%,${INK.cardBot} 100%)`, border: `1px solid ${INK.edgeA}`,
      boxShadow: 'inset 0 1px 0 rgba(228,192,120,0.10), 0 30px 60px rgba(0,0,0,0.55)',
      padding: '34px 34px 30px', display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <span style={{ fontSize: 9, fontWeight: 600, letterSpacing: '0.32em', color: GOLD_DEEP }}>CAREER MODE</span>
        <div style={{ flex: 1, height: 1, background: 'linear-gradient(90deg,rgba(201,160,99,0.5),transparent)' }} />
      </div>
      <div style={{ fontFamily: SERIF, fontSize: 36, fontWeight: 500, color: INK.txtHi, marginTop: 18, lineHeight: 1.05, letterSpacing: '-0.01em' }}>
        Create your <em style={{ fontStyle: 'italic', color: GOLD_BRIGHT }}>trader.</em>
      </div>
      <div style={{ fontSize: 12.5, color: INK.txtFaint, marginTop: 12, lineHeight: 1.6, maxWidth: 320 }}>
        The identity that follows you from graduate to the top of the market.
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 18, marginTop: 30 }}>
        <div>
          <div style={{ fontSize: 9, fontWeight: 600, letterSpacing: '0.26em', color: INK.txtFaint }}>FIRST NAME</div>
          <input value={first} onChange={e => onFirst(e.target.value.slice(0, 16))} maxLength={16}
            style={{ background: 'transparent', border: 'none', borderBottom: `1px solid #332C24`, padding: '8px 0 10px',
              fontFamily: SERIF, fontSize: 20, color: INK.txtHi, width: '100%' }}
            onFocus={e => (e.currentTarget.style.borderBottomColor = GOLD)}
            onBlur={e => (e.currentTarget.style.borderBottomColor = '#332C24')} />
        </div>
        <div>
          <div style={{ fontSize: 9, fontWeight: 600, letterSpacing: '0.26em', color: INK.txtFaint }}>SURNAME</div>
          <input value={last} onChange={e => onLast(e.target.value.slice(0, 18))} maxLength={18}
            style={{ background: 'transparent', border: 'none', borderBottom: `1px solid #332C24`, padding: '8px 0 10px',
              fontFamily: SERIF, fontSize: 20, color: INK.txtHi, width: '100%' }}
            onFocus={e => (e.currentTarget.style.borderBottomColor = GOLD)}
            onBlur={e => (e.currentTarget.style.borderBottomColor = '#332C24')} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '96px 1fr', gap: 22 }}>
          <div>
            <div style={{ fontSize: 9, fontWeight: 600, letterSpacing: '0.26em', color: INK.txtFaint }}>INITIALS</div>
            <input value={initialsRaw || autoInit} onChange={e => onInitials(e.target.value.replace(/[^a-z]/gi, '').slice(0, 3))} maxLength={3}
              style={{ background: 'transparent', border: 'none', borderBottom: `1px solid #332C24`, padding: '8px 0 10px',
                fontFamily: SERIF, fontSize: 20, color: INK.txtHi, width: '100%', letterSpacing: '0.12em', textTransform: 'uppercase' }}
              onFocus={e => (e.currentTarget.style.borderBottomColor = GOLD)}
              onBlur={e => (e.currentTarget.style.borderBottomColor = '#332C24')} />
          </div>
          <div style={{ position: 'relative' }}>
            <div style={{ fontSize: 9, fontWeight: 600, letterSpacing: '0.26em', color: INK.txtFaint }}>NATIONALITY</div>
            <div onClick={toggleNat} style={{ display: 'flex', alignItems: 'center', gap: 10,
              borderBottom: `1px solid ${natOpen ? GOLD : '#332C24'}`, padding: '8px 0 10px', cursor: 'pointer' }}>
              <span style={{ fontSize: 17, lineHeight: 1 }}>{flagOf(N[0])}</span>
              <span style={{ fontFamily: SERIF, fontSize: 20, color: INK.txtHi, whiteSpace: 'nowrap', overflow: 'hidden',
                textOverflow: 'ellipsis', flex: 1, minWidth: 0 }}>{N[1]}</span>
              <span style={{ color: GOLD_DEEP, fontSize: 11 }}>{natOpen ? '⌃' : '⌄'}</span>
            </div>
          </div>
        </div>
      </div>

      {natOpen && (
        <div style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0,
          background: `linear-gradient(180deg,${INK.cardTop} 0%,${INK.cardBot} 100%)`, zIndex: 3, padding: '30px 34px', display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 9, fontWeight: 600, letterSpacing: '0.32em', color: GOLD_DEEP }}>NATIONALITY</span>
            <span onClick={toggleNat} style={{ fontSize: 10, fontWeight: 600, letterSpacing: '0.16em', color: INK.txtFaint, cursor: 'pointer' }}>CLOSE ✕</span>
          </div>
          <input value={natQuery} onChange={e => onNatQuery(e.target.value)} placeholder="Search countries…" autoFocus
            style={{ marginTop: 16, background: 'transparent', border: 'none', borderBottom: '1px solid #332C24', padding: '8px 0 10px',
              fontFamily: SERIF, fontSize: 20, color: INK.txtHi, width: '100%' }} />
          <div style={{ fontSize: 9, letterSpacing: '0.14em', color: INK.txtWhisper, marginTop: 10 }}>{natList.length} COUNTRIES</div>
          <div style={{ flex: 1, overflowY: 'auto', marginTop: 10, minHeight: 0 }}>
            {natList.map(n => (
              <div key={n[0]} onClick={() => onPickNat(n[0])} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '10px 6px',
                borderBottom: '1px solid rgba(255,255,255,0.04)', cursor: 'pointer',
                background: n[0] === N[0] ? 'rgba(201,160,99,0.10)' : 'transparent' }}>
                <span style={{ fontSize: 18, lineHeight: 1, width: 24 }}>{flagOf(n[0])}</span>
                <span style={{ fontFamily: SERIF, fontSize: 15, color: n[0] === N[0] ? GOLD_BRIGHT : INK.txtBody, flex: 1 }}>{n[1]}</span>
                <span style={{ fontSize: 9, letterSpacing: '0.14em', color: INK.txtWhisper }}>{n[0]}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div style={{ marginTop: 'auto', paddingTop: 26, borderTop: `1px solid ${INK.hairline}` }}>
        <div style={{ fontSize: 9, fontWeight: 600, letterSpacing: '0.3em', color: GOLD_DEEP }}>TRADER ID</div>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, marginTop: 10 }}>
          <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.14em', color: '#C9C2B4', whiteSpace: 'nowrap',
            overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0 }}>{idName}</span>
          <span style={{ fontSize: 10, fontWeight: 600, letterSpacing: '0.14em', color: INK.txtFaint, whiteSpace: 'nowrap', flexShrink: 0 }}>{idCountry} · {initials}</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', marginTop: 10, overflow: 'hidden' }}>
          <span style={{ fontSize: 7.5, fontWeight: 600, letterSpacing: '0.3em', color: INK.txtWhisper, whiteSpace: 'nowrap' }}>YOUR IDENTITY. A BIGGER TOMORROW.</span>
          <span style={{ fontFamily: SCRIPT, fontSize: sigSizeCard, color: GOLD_BRIGHT, lineHeight: 1.1, transform: 'rotate(-5deg)',
            whiteSpace: 'nowrap', padding: '6px 8px 0 0', maxWidth: '100%' }}>{signature}</span>
        </div>
      </div>

      <button onClick={onContinue} style={{ marginTop: 24, padding: '17px 0', width: '100%', cursor: 'pointer',
        border: '1px solid rgba(228,192,120,0.55)', background: 'linear-gradient(180deg,rgba(228,192,120,0.14),rgba(228,192,120,0.04))',
        color: GOLD_BRIGHT, fontSize: 11, fontWeight: 600, letterSpacing: '0.3em', display: 'flex', alignItems: 'center',
        justifyContent: 'center', gap: 12 }}>CONTINUE TO CHARACTER <span style={{ fontSize: 13 }}>→</span></button>
    </div>
  )
}

// ─── Step 1 · Character ──────────────────────────────────────────────────
function CharacterPanel({ gender, onGender, onShuffle, maleCount, femaleCount, pageSlice, selectedId, onPick,
  curPage, pageCount, onPrevPage, onNextPage, onPickPage, onContinue }) {
  const capsuleW = `calc(${100 / pageCount}% - 4px)`
  const capsuleX = `calc(${(curPage / pageCount) * 100}% + 3px)`
  return (
    <div style={{ position: 'absolute', right: 30, top: 88, width: 404, bottom: 80, display: 'flex', flexDirection: 'column' }}>
      <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.24em', color: GOLD }}>TRADER</span>
      <div style={{ fontFamily: SERIF, fontSize: 31, fontWeight: 600, color: INK.txtBody, marginTop: 6, lineHeight: 1.1 }}>Choose your trader.</div>
      <div style={{ fontSize: 12, color: INK.txtFaint, marginTop: 8, lineHeight: 1.55 }}>
        Pick the face that will carry your name through every desk, deal and headline.
      </div>

      <div style={{ display: 'flex', gap: 8, marginTop: 18, flexShrink: 0 }}>
        <button onClick={() => onGender('male')} style={genderChipStyle(gender === 'male')}>Male · {maleCount}</button>
        <button onClick={() => onGender('female')} style={genderChipStyle(gender === 'female')}>Female · {femaleCount}</button>
        <button onClick={onShuffle} title="Surprise me" style={{ width: 44, flexShrink: 0, cursor: 'pointer', background: 'transparent',
          border: `1px solid ${INK.edgeC}`, color: GOLD, fontSize: 15 }}>⚄</button>
      </div>

      <div style={{ marginTop: 16, flexShrink: 0 }}>
        <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.2em', color: INK.txtFaint }}>ALL TRADERS</span>
      </div>

      <div style={{ flex: '0 1 auto', minHeight: 0, maxHeight: 392, marginTop: 10, display: 'grid',
        gridTemplateColumns: '1fr 1fr 1fr 1fr', gridAutoRows: 'max-content', alignContent: 'start', gap: 7, overflow: 'hidden' }}>
        {pageSlice.map(c => {
          const on = c.id === selectedId
          return (
            <div key={c.id} onClick={() => onPick(c.id)} style={{ position: 'relative', border: `2px solid ${on ? GOLD : INK.edgeB}`,
              background: on ? 'rgba(201,160,99,0.08)' : '#151210', cursor: 'pointer', overflow: 'hidden',
              boxShadow: on ? '0 0 0 1px rgba(201,160,99,0.35), 0 10px 26px rgba(0,0,0,0.5)' : 'none' }}>
              <div style={{ width: '100%', paddingTop: '125%', position: 'relative' }}>
                <img src={c.images?.fullBody} alt="" draggable="false" style={{ position: 'absolute', inset: 0, display: 'block',
                  width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center top', transform: 'scale(3.8)',
                  transformOrigin: '50% 0%', background: '#100E0C' }} />
              </div>
              <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '34%',
                background: 'linear-gradient(180deg,transparent,rgba(11,10,9,0.85))', pointerEvents: 'none' }} />
              <span style={{ position: 'absolute', left: 6, bottom: 5, fontFamily: MONO, fontSize: 8, letterSpacing: '0.1em',
                color: on ? GOLD_BRIGHT : INK.txtGhost }}>{c.id}</span>
              {on && (
                <div style={{ position: 'absolute', right: 5, top: 5, width: 16, height: 16, borderRadius: '50%', background: GOLD,
                  color: INK.ground, fontSize: 9, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  animation: 'cyt-pop 0.35s ease-out' }}>✓</div>
              )}
            </div>
          )
        })}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16, flex: 1, minHeight: 0 }}>
        <div onClick={onPrevPage} style={{ cursor: 'pointer', width: 38, height: 38, border: `1px solid ${INK.edgeC}`, color: INK.txtFaint,
          fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>‹</div>
        <div style={{ position: 'relative', flex: 1, maxWidth: 280, height: 52, background: 'rgba(255,255,255,0.03)',
          border: `1px solid ${INK.edgeC}`, borderRadius: 30, display: 'flex', alignItems: 'center', padding: '0 6px',
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.04)' }}>
          <div style={{ position: 'absolute', top: 6, bottom: 6, width: capsuleW, left: capsuleX, borderRadius: 24,
            background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.16)',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.1)', transition: 'left 0.32s cubic-bezier(.4,0,.2,1)',
            display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ fontFamily: MONO, fontSize: 15, fontWeight: 600, color: INK.txtBody, letterSpacing: '0.02em' }}>
              {String(curPage + 1).padStart(2, '0')}
            </span>
          </div>
          {Array.from({ length: pageCount }, (_, i) => (
            <div key={i} onClick={() => onPickPage(i)} style={{ flex: 1, textAlign: 'center', cursor: 'pointer',
              fontFamily: MONO, fontSize: 15, fontWeight: 600, color: i === curPage ? 'transparent' : INK.txtGhost,
              position: 'relative', zIndex: 1 }}>{i === curPage ? '' : String(i + 1).padStart(2, '0')}</div>
          ))}
        </div>
        <div onClick={onNextPage} style={{ cursor: 'pointer', width: 38, height: 38, border: `1px solid ${INK.edgeC}`, color: INK.txtFaint,
          fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>›</div>
      </div>

      <button onClick={onContinue} style={{ marginTop: 12, padding: '17px 0', width: '100%', cursor: 'pointer',
        border: '1px solid rgba(228,192,120,0.55)', background: 'linear-gradient(180deg,rgba(228,192,120,0.14),rgba(228,192,120,0.04))',
        color: GOLD_BRIGHT, fontSize: 11, fontWeight: 600, letterSpacing: '0.3em', display: 'flex', alignItems: 'center',
        justifyContent: 'center', gap: 12, flexShrink: 0, boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.08)' }}>
        CONTINUE TO PREVIEW <span style={{ fontSize: 13 }}>→</span>
      </button>
    </div>
  )
}

// ─── Step 2 · Preview ────────────────────────────────────────────────────
function PreviewPanel({ plateName, natAdj, deskCity, selectedId, posLabel, onChangeTrader, deskFirm, deskSpec, signature, sigSizePreview, onEnter }) {
  return (
    <div style={{ position: 'absolute', right: 30, top: 88, width: 404, bottom: 80, display: 'flex', flexDirection: 'column' }}>
      <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.24em', color: GOLD }}>PREVIEW</span>
      <div style={{ fontFamily: SERIF, fontSize: 31, fontWeight: 600, color: INK.txtBody, marginTop: 6, lineHeight: 1.1 }}>Ready for the desk.</div>
      <div style={{ height: 1, background: INK.edgeB, marginTop: 22 }} />

      <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.22em', color: GOLD, marginTop: 20 }}>IDENTITY</span>
      <div style={{ fontFamily: SERIF, fontSize: 24, color: INK.txtBody, marginTop: 6 }}>{plateName}</div>
      <div style={{ fontSize: 12, color: INK.txtFaint, marginTop: 4 }}>{natAdj} · {deskCity}</div>
      <div style={{ height: 1, background: INK.edgeB, marginTop: 20 }} />

      <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.22em', color: GOLD, marginTop: 20 }}>TRADER</span>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 10 }}>
        <div style={{ width: 56, height: 56, border: `1px solid ${INK.edgeC}`, overflow: 'hidden', background: '#151210', flexShrink: 0 }}>
          <img src={getEntry(selectedId)?.images?.fullBody} alt="" draggable="false" style={{ display: 'block', width: '100%', height: '100%',
            objectFit: 'cover', objectPosition: 'center top', transform: 'scale(3.4)', transformOrigin: '50% 0%' }} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontFamily: SERIF, fontSize: 15, color: INK.txtBody }}>Trader {selectedId}</div>
          <div style={{ fontFamily: MONO, fontSize: 9, letterSpacing: '0.16em', color: INK.txtGhost, marginTop: 3 }}>{posLabel}</div>
          <button onClick={onChangeTrader} style={{ marginTop: 10, display: 'inline-flex', alignItems: 'center', gap: 9,
            padding: '8px 14px 8px 12px', cursor: 'pointer', background: 'linear-gradient(180deg,rgba(228,192,120,0.10),rgba(228,192,120,0.02))',
            border: '1px solid rgba(201,160,99,0.45)', color: GOLD_BRIGHT, fontFamily: SANS, fontSize: 9, fontWeight: 600,
            letterSpacing: '0.26em', boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.08)' }}>
            <span style={{ fontSize: 12, lineHeight: 1 }}>↺</span>CHANGE TRADER
          </button>
        </div>
      </div>
      <div style={{ height: 1, background: INK.edgeB, marginTop: 20 }} />

      <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.22em', color: GOLD, marginTop: 20 }}>CAREER</span>
      <div style={{ fontSize: 14, color: INK.txtBody, marginTop: 8 }}>{deskFirm} · {deskCity}</div>
      <div style={{ fontSize: 12, color: INK.txtFaint, marginTop: 3 }}>{deskSpec}</div>
      <div style={{ height: 1, background: INK.edgeB, marginTop: 20 }} />

      <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.22em', color: GOLD, marginTop: 20 }}>SIGNATURE</span>
      <div style={{ position: 'relative', display: 'inline-block', marginTop: 6, padding: '0 10px 14px 6px' }}>
        <div style={{ fontFamily: SCRIPT, fontSize: sigSizePreview, color: GOLD_BRIGHT, lineHeight: 1.05, transform: 'rotate(-4deg)', whiteSpace: 'nowrap' }}>{signature}</div>
        <svg viewBox="0 0 300 24" preserveAspectRatio="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, width: '100%', height: 22, overflow: 'visible' }}>
          <path d="M4 16 C 60 26, 150 4, 296 12" fill="none" stroke={GOLD} strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      </div>

      <button onClick={onEnter} style={{ marginTop: 'auto', padding: '18px 0', width: '100%', cursor: 'pointer', border: 'none',
        background: `linear-gradient(90deg,${GOLD},${GOLD_BRIGHT})`, color: INK.ground, fontSize: 12, fontWeight: 700,
        letterSpacing: '0.24em', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
        CONFIRM TRADER <span>→</span>
      </button>
    </div>
  )
}

// ─── Main ────────────────────────────────────────────────────────────────
export default function CreateTrader({ onBegin, onBack, defaultName = '' }) {
  const [fitRef, scale] = useFillScale()
  const nameParts = defaultName.trim().split(/\s+/)
  const [step, setStep] = useState(0)
  const [first, setFirst] = useState(nameParts[0] || '')
  const [last, setLast] = useState(nameParts.slice(1).join(' ') || '')
  const [initialsRaw, setInitialsRaw] = useState('')
  const [nat, setNat] = useState('CH')
  const [natOpen, setNatOpen] = useState(false)
  const [natQuery, setNatQuery] = useState('')
  const [page, setPage] = useState(0)

  const { gender, characterId: selectedId } = useCharacterConfig()

  useEffect(() => { resetCharacter() }, [])

  const list = useMemo(() => entries('preset', { gender }), [gender])
  const maleCount = count('preset', 'male'), femaleCount = count('preset', 'female')
  const pageCount = Math.max(1, Math.ceil(list.length / PAGE_SIZE))
  const curPage = Math.min(page, pageCount - 1)
  const pageSlice = list.slice(curPage * PAGE_SIZE, curPage * PAGE_SIZE + PAGE_SIZE)
  const idx = list.findIndex(c => c.id === selectedId)
  const sel = getEntry(selectedId)

  const trimmed = `${first} ${last}`.trim() || 'Unnamed Trader'
  const autoInit = trimmed.split(/\s+/).map(p => p[0]).join('').slice(0, 3).toUpperCase()
  const initials = (initialsRaw || autoInit).toUpperCase().slice(0, 3)
  const N = NATIONS.find(n => n[0] === nat) || NATIONS[0]
  const q = natQuery.trim().toLowerCase()
  const natList = NATIONS.filter(n => !q || n[1].toLowerCase().includes(q) || n[2].toLowerCase().includes(q) || n[0].toLowerCase() === q)
  const signature = (first ? first[0].toUpperCase() + '. ' : '') + last
  const sigFit = (maxPx, cap) => Math.round(Math.max(26, Math.min(cap, maxPx / (0.34 * Math.max(4, signature.length))))) + 'px'

  const city = CITIES[START_CITY]
  const firm = defaultFirmForCity(START_CITY)
  const deskCity = city?.name || 'Geneva', deskCountry = 'Switzerland'
  const deskFirm = firm?.shortName || firm?.name || 'Alpha Grain SA'
  const deskSpec = firm?.specialtyLabel || 'Grains + crude'

  // ── Selection helpers ──
  const selectId = (id) => {
    const i = list.findIndex(c => c.id === id)
    setCharacter({ characterId: id })
    if (i >= 0) setPage(Math.floor(i / PAGE_SIZE))
  }
  const shuffle = () => {
    const pool = list.filter(c => c.id !== selectedId)
    if (!pool.length) return
    selectId(pool[Math.floor(Math.random() * pool.length)].id)
  }
  const pickGender = (g) => { setGender(g); setPage(0) }

  // ── Hero grounding (alpha-scan) ──
  const imgRef = useRef(null), reflRef = useRef(null), shadowRef = useRef(null), heroWrapRef = useRef(null)
  const footCache = useRef(new Map())
  const groundKeyRef = useRef('')

  const layoutGround = () => {
    const img = imgRef.current, refl = reflRef.current, sh = shadowRef.current
    if (!img || !refl || !sh) return
    if (!img.getAttribute('src') || !img.complete || !img.naturalWidth) {
      sh.style.display = 'none'; refl.style.display = 'none'
      return
    }
    const box = img.parentElement?.parentElement
    if (!box) return
    const bw = box.clientWidth, bh = box.clientHeight
    const src = img.getAttribute('src')
    const key = src + '|' + bw + '|' + bh
    if (groundKeyRef.current === key) return
    groundKeyRef.current = key
    sh.style.display = ''; refl.style.display = ''
    const iw = img.naturalWidth, ih = img.naturalHeight
    const s = Math.min(bw / iw, bh / ih)
    const rw = iw * s, rh = ih * s
    const m = measureFootPad(img, footCache) || { footPad: 0, figCx: 0 }
    const sole = m.footPad * rh
    const shift = -(m.figCx * rw)
    img.style.left = shift + 'px'
    sh.style.width = (rw * 0.62) + 'px'
    sh.style.height = (rw * 0.13) + 'px'
    sh.style.bottom = (sole - rw * 0.065) + 'px'
    sh.style.filter = 'blur(' + Math.max(2, rw * 0.012) + 'px)'
    refl.style.width = rw + 'px'; refl.style.height = rh + 'px'
    refl.style.left = ((bw - rw) / 2 + shift) + 'px'
    refl.style.top = (bh - sole - (m.footPad * rh)) + 'px'
  }

  useEffect(() => {
    const img = imgRef.current, wrap = heroWrapRef.current
    if (!img || !wrap) return
    const heroSrc = sel?.images?.fullBody || ''
    if (heroSrc && img.getAttribute('src') !== heroSrc) {
      wrap.style.opacity = '0'; wrap.style.transform = 'translateY(8px) scale(0.985)'
      img.src = heroSrc
      if (reflRef.current) reflRef.current.src = heroSrc
    } else if (!heroSrc) {
      img.removeAttribute('src'); img.style.display = 'none'
      if (reflRef.current) { reflRef.current.removeAttribute('src'); reflRef.current.style.display = 'none' }
    }
    if (img.complete && img.naturalWidth) { wrap.style.opacity = '1'; wrap.style.transform = 'translateY(0) scale(1)'; layoutGround() }
  }, [selectedId, step])

  useEffect(() => { layoutGround() }, [scale, step])

  const onImgLoad = () => {
    layoutGround()
    if (heroWrapRef.current) { heroWrapRef.current.style.opacity = '1'; heroWrapRef.current.style.transform = 'translateY(0) scale(1)' }
  }

  // ── Keyboard ──
  useEffect(() => {
    const onKey = (e) => {
      if (e.target && e.target.tagName === 'INPUT') return
      if (e.key === 'Enter') { if (step < 2) setStep(s => Math.min(2, s + 1)); return }
      if (step !== 1) return
      const i = list.findIndex(c => c.id === selectedId)
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { const n = list[(i + 1) % list.length]; if (n) selectId(n.id) }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { const n = list[(i - 1 + list.length) % list.length]; if (n) selectId(n.id) }
      else if (e.key === 'r' || e.key === 'R') shuffle()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [step, list, selectedId])

  const backLabel = step === 0 ? 'BACK' : step === 1 ? 'IDENTITY' : 'TRADER'
  const goBack = () => { if (step === 0) onBack(); else setStep(step - 1) }
  const crumb = ['IDENTITY', 'CHARACTER', 'PREVIEW'][step]
  const stageTag = step === 2 ? 'PREVIEW' : (idx >= 0 ? String(idx + 1).padStart(2, '0') : '—') + ' / ' + String(list.length).padStart(2, '0')

  const enterCareer = () => {
    sfx.click()
    onBegin({
      name: trimmed,
      firstName: first.trim(),
      surname: last.trim(),
      initials,
      nationality: N[2],
      signature,
      appearance: toAppearancePayload(),
      cityId: START_CITY,
    })
  }

  return (
    <div ref={fitRef} className="h-screen w-full overflow-hidden flex flex-col justify-center" style={{ background: INK.ground }}>
      <style>{`
        @keyframes cyt-sweep{0%{transform:translateX(-140%) skewX(-18deg);}100%{transform:translateX(260%) skewX(-18deg);}}
        @keyframes cyt-ring{0%{transform:scale(0.96);opacity:0.55;}50%{transform:scale(1);opacity:1;}100%{transform:scale(0.96);opacity:0.55;}}
        @keyframes cyt-dust{0%{transform:translateY(0) translateX(0);opacity:0;}15%{opacity:0.7;}85%{opacity:0.5;}100%{transform:translateY(-140px) translateX(18px);opacity:0;}}
        @keyframes cyt-pop{0%{transform:scale(0.6);opacity:0;}60%{transform:scale(1.12);opacity:1;}100%{transform:scale(1);opacity:1;}}
      `}</style>
      <div style={{ height: CANVAS_H * scale, width: CANVAS_W * scale, margin: '0 auto' }}>
        <div className="relative" style={{ width: CANVAS_W, height: CANVAS_H, transform: `scale(${scale})`, transformOrigin: 'top left', background: INK.ground }}>

          <TopBar crumb={crumb} initials={initials} />
          <StepRail step={step} reachableNext={trimmed !== 'Unnamed Trader'} onPick={setStep} onBack={goBack} backLabel={backLabel} />

          <Stage showHero={step >= 1} sel={sel} idx={idx} listLen={list.length} plateName={trimmed} deskCityUpper={deskCity.toUpperCase()}
            stageTag={stageTag} imgRef={imgRef} reflRef={reflRef} shadowRef={shadowRef} heroWrapRef={heroWrapRef}
            onImgLoad={onImgLoad} noArt={!sel} selectedId={selectedId} />

          {step === 0 && (
            <IdentityPanel first={first} last={last} onFirst={setFirst} onLast={setLast}
              initialsRaw={initialsRaw} autoInit={autoInit} onInitials={setInitialsRaw}
              N={N} natOpen={natOpen} toggleNat={() => { setNatOpen(o => !o); setNatQuery('') }}
              natQuery={natQuery} onNatQuery={setNatQuery} natList={natList}
              onPickNat={(code) => { setNat(code); setNatOpen(false); setNatQuery('') }}
              idName={trimmed.toUpperCase()} idCountry={N[1].toUpperCase()} initials={initials}
              signature={signature} sigSizeCard={sigFit(320, 46)}
              onContinue={() => { sfx.click(); setStep(1) }} />
          )}

          {step === 1 && (
            <CharacterPanel gender={gender} onGender={pickGender} onShuffle={shuffle}
              maleCount={maleCount} femaleCount={femaleCount} pageSlice={pageSlice} selectedId={selectedId}
              onPick={selectId} curPage={curPage} pageCount={pageCount}
              onPrevPage={() => setPage((curPage - 1 + pageCount) % pageCount)}
              onNextPage={() => setPage((curPage + 1) % pageCount)} onPickPage={setPage}
              onContinue={() => { sfx.click(); setStep(2) }} />
          )}

          {step === 2 && (
            <PreviewPanel plateName={trimmed} natAdj={N[2]} deskCity={deskCity} selectedId={selectedId}
              posLabel={(idx >= 0 ? String(idx + 1).padStart(2, '0') : '—') + ' / ' + String(list.length).padStart(2, '0')}
              onChangeTrader={() => { sfx.click(); setStep(1) }} deskFirm={deskFirm} deskSpec={deskSpec}
              signature={signature} sigSizePreview={sigFit(370, 64)} onEnter={enterCareer} />
          )}

          <BottomBar deskCityUpper={deskCity.toUpperCase()} deskCountryUpper={deskCountry.toUpperCase()}
            deskFirmUpper={deskFirm.toUpperCase()} verTag={'0' + (step + 1) + '.00'} />
        </div>
      </div>
    </div>
  )
}
