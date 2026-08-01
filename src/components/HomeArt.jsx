// HomeArt.jsx — code-drawn SVG art for the home screen slots. On-brand,
// crisp at any size, zero external assets. Each is a fallback: when a real
// photo exists at /public/home/<slot>.jpg it renders on top (see MainMenu).
//
// Palette: gold #C8A84B / warm #E8C56B, navy #0A0E1A, slate #10182A.

import React from 'react'

const svgProps = {
  width: '100%', height: '100%',
  preserveAspectRatio: 'xMidYMid slice',
  style: { position: 'absolute', inset: 0, display: 'block' },
}

// ── Hero: a gold bar catching light, refinery bokeh, wet reflection ─────────
export function HeroArt() {
  return (
    <svg viewBox="0 0 320 200" {...svgProps}>
      <defs>
        <radialGradient id="ha-glow" cx="62%" cy="46%" r="55%">
          <stop offset="0%" stopColor="#E8C56B" stopOpacity="0.55" />
          <stop offset="45%" stopColor="#B7861F" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#0A0E1A" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ha-bar" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FBE7A8" />
          <stop offset="45%" stopColor="#D9AF4A" />
          <stop offset="100%" stopColor="#8A6418" />
        </linearGradient>
        <linearGradient id="ha-bar-top" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#FFF3CF" />
          <stop offset="100%" stopColor="#E4BC5C" />
        </linearGradient>
      </defs>

      {/* warm glow */}
      <rect x="0" y="0" width="320" height="200" fill="url(#ha-glow)" />

      {/* refinery silhouette, right */}
      <g fill="#12100A" opacity="0.9">
        <rect x="250" y="70" width="26" height="60" rx="4" />
        <rect x="284" y="58" width="20" height="72" rx="4" />
        <rect x="238" y="92" width="10" height="38" />
        <rect x="278" y="86" width="4" height="44" />
        <rect x="306" y="96" width="4" height="34" />
      </g>
      <g fill="#E8C56B" opacity="0.85">
        {[[258,84],[266,98],[290,74],[296,104],[248,110],[300,120]].map(([x,y],i)=>(
          <circle key={i} cx={x} cy={y} r="1.3" />
        ))}
      </g>

      {/* light beam off the bar */}
      <path d="M150 96 L86 58" stroke="#F4D483" strokeWidth="1.4" opacity="0.5" strokeLinecap="round" />

      {/* the gold bar (lying, glossy) */}
      <path d="M150 100 L226 84 L248 100 L172 118 Z" fill="url(#ha-bar)" />
      <path d="M150 100 L226 84 L232 90 L156 106 Z" fill="url(#ha-bar-top)" />
      <path d="M172 118 L248 100 L248 108 L172 126 Z" fill="#6E4E12" />
      {/* highlight streak */}
      <path d="M160 100 L214 89 L216 92 L162 103 Z" fill="#FFF6D8" opacity="0.75" />

      {/* ore chunks */}
      <g fill="#151109" stroke="#C8A84B" strokeWidth="0.6" strokeOpacity="0.5">
        <path d="M258 132 l10 -3 6 6 -5 8 -10 -2 -3 -7 z" />
        <path d="M276 140 l8 -2 5 5 -4 6 -8 -1 -2 -6 z" />
        <path d="M244 140 l7 -2 4 4 -3 6 -7 -1 -2 -5 z" />
      </g>

      {/* wet reflection under the bar */}
      <g opacity="0.22">
        <path d="M150 128 L226 144 L248 128 L172 110 Z" fill="url(#ha-bar)" />
      </g>
      <rect x="0" y="150" width="320" height="50" fill="#0A0E1A" opacity="0.6" />
    </svg>
  )
}

// ── Career: a lone figure over a night skyline ──────────────────────────────
export function CareerArt() {
  const buildings = [
    [8, 150, 22, 90], [34, 120, 26, 120], [64, 96, 20, 144], [88, 130, 30, 110],
    [122, 108, 22, 132], [148, 138, 24, 102], [176, 118, 20, 122],
  ]
  return (
    <svg viewBox="0 0 200 240" {...svgProps}>
      <defs>
        <linearGradient id="ca-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#26344A" />
          <stop offset="60%" stopColor="#141A2A" />
          <stop offset="100%" stopColor="#0A0E1A" />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="200" height="240" fill="url(#ca-sky)" />
      {/* stars */}
      <g fill="#E8C56B" opacity="0.5">
        {[[30,26],[150,20],[100,40],[176,54],[54,48]].map(([x,y],i)=>(<circle key={i} cx={x} cy={y} r="0.8" />))}
      </g>
      {/* skyline */}
      <g fill="#0C1220">
        {buildings.map(([x,y,w,h],i)=>(<rect key={i} x={x} y={y} width={w} height={h} />))}
      </g>
      {/* lit windows */}
      <g fill="#E8C56B" opacity="0.7">
        {buildings.flatMap(([x,y,w],bi)=>[0,1,2].map(r=>(
          <rect key={`${bi}-${r}`} x={x + 5 + (r%2)*7} y={y + 12 + r*22} width="2.4" height="3" />
        )))}
      </g>
      {/* foreground figure, facing away */}
      <g fill="#04060C">
        <ellipse cx="78" cy="150" rx="11" ry="12" />
        <path d="M60 240 C60 190 66 172 78 170 C90 172 96 190 96 240 Z" />
        <path d="M96 240 C96 196 92 182 84 178 L110 186 C114 200 114 220 112 240 Z" opacity="0.85" />
      </g>
    </svg>
  )
}

// ── Leagues: the earth at night, cities as a gold network ───────────────────
export function LeaguesArt() {
  const cities = [
    [70, 150], [96, 132], [122, 148], [110, 170], [84, 176], [134, 166], [58, 168], [100, 152],
  ]
  const links = [[0,1],[1,2],[2,5],[7,3],[0,6],[4,7],[1,7],[3,5]]
  return (
    <svg viewBox="0 0 200 240" {...svgProps}>
      <defs>
        <radialGradient id="le-globe" cx="50%" cy="75%" r="62%">
          <stop offset="0%" stopColor="#1D3350" />
          <stop offset="60%" stopColor="#0E1B2C" />
          <stop offset="100%" stopColor="#080D16" />
        </radialGradient>
        <clipPath id="le-clip"><circle cx="100" cy="216" r="96" /></clipPath>
      </defs>
      <circle cx="100" cy="216" r="96" fill="url(#le-globe)" />
      <circle cx="100" cy="216" r="96" fill="none" stroke="#3A6E92" strokeOpacity="0.4" strokeWidth="1.4" />
      <g clipPath="url(#le-clip)">
        {/* meridians / parallels */}
        <g fill="none" stroke="#3A6E92" strokeOpacity="0.28" strokeWidth="0.9">
          <ellipse cx="100" cy="216" rx="96" ry="40" />
          <ellipse cx="100" cy="216" rx="60" ry="96" />
          <ellipse cx="100" cy="216" rx="96" ry="70" />
          <path d="M4 176 H196 M14 148 H186 M30 126 H170" />
        </g>
        {/* network links */}
        <g stroke="#C8A84B" strokeOpacity="0.5" strokeWidth="0.9">
          {links.map(([a,b],i)=>(
            <line key={i} x1={cities[a][0]} y1={cities[a][1]} x2={cities[b][0]} y2={cities[b][1]} />
          ))}
        </g>
        {/* city dots */}
        <g fill="#F4D483">
          {cities.map(([x,y],i)=>(<circle key={i} cx={x} cy={y} r="1.7" />))}
        </g>
      </g>
    </svg>
  )
}

// ── Competitions: a gold trophy under a warm spotlight ──────────────────────
export function CompetitionsArt() {
  return (
    <svg viewBox="0 0 200 240" {...svgProps}>
      <defs>
        <radialGradient id="co-spot" cx="50%" cy="52%" r="52%">
          <stop offset="0%" stopColor="#E8C56B" stopOpacity="0.5" />
          <stop offset="55%" stopColor="#8A6418" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#0A0E1A" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="co-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FBE7A8" />
          <stop offset="50%" stopColor="#C8A84B" />
          <stop offset="100%" stopColor="#7C5A1C" />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="200" height="240" fill="url(#co-spot)" />
      <g fill="url(#co-gold)">
        {/* cup */}
        <path d="M72 92 L128 92 Q128 138 100 146 Q72 138 72 92 Z" />
        <ellipse cx="100" cy="92" rx="28" ry="6" fill="#FFF3CF" opacity="0.85" />
        {/* stem + base */}
        <rect x="96" y="146" width="8" height="16" />
        <path d="M84 162 L116 162 L122 172 L78 172 Z" />
        <rect x="82" y="172" width="36" height="7" rx="1.5" />
        {/* handles */}
        <path d="M72 98 C56 98 56 122 74 124" fill="none" stroke="url(#co-gold)" strokeWidth="5" />
        <path d="M128 98 C144 98 144 122 126 124" fill="none" stroke="url(#co-gold)" strokeWidth="5" />
      </g>
      {/* cup highlight */}
      <path d="M84 96 Q86 126 100 138" fill="none" stroke="#FFF6D8" strokeWidth="2.4" opacity="0.55" strokeLinecap="round" />
      {/* base glow */}
      <ellipse cx="100" cy="182" rx="46" ry="8" fill="#E8C56B" opacity="0.18" />
    </svg>
  )
}
