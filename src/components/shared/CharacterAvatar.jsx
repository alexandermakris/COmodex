import React, { useId } from 'react'

// COmodex original portrait avatar — flat-design illustrated boardroom style.
// All shapes are inline SVG paths. No external images.
//
// Data model (all keys optional, legacy saves render unchanged):
//   appearance: { faceShape, skinTone, hairstyle, hairColour, eyeColour,
//                 facialHair, glasses, eyebrow, nose, mouth, jaw, eyeShape }
//   style:      { garment, garmentColour, pattern, shirtColour, tie, watch,
//                 suitColour /* legacy alias for garmentColour */ }

export const SKIN_TONES = [
  { key: 'porcelain', value: '#F4D9C4' },
  { key: 'fair',      value: '#E8BFA0' },
  { key: 'honey',     value: '#D8AA84' },
  { key: 'tan',       value: '#C99973' },
  { key: 'olive',     value: '#A87854' },
  { key: 'brown',     value: '#7A4F35' },
  { key: 'deep',      value: '#4E2E1E' },
  { key: 'ebony',     value: '#38221A' },
]

export const HAIR_COLOURS = [
  { key: 'black',     value: '#1A1410' },
  { key: 'darkbrown', value: '#3B2418' },
  { key: 'brown',     value: '#6B4226' },
  { key: 'sandy',     value: '#A07750' },
  { key: 'blonde',    value: '#D9B57A' },
  { key: 'red',       value: '#A8412A' },
  { key: 'grey',      value: '#7A7A7A' },
  { key: 'silver',    value: '#C8C8CE' },
]

export const EYE_COLOURS = [
  { key: 'brown', value: '#5A3A22' },
  { key: 'hazel', value: '#8A6A3A' },
  { key: 'green', value: '#3F6E4F' },
  { key: 'blue',  value: '#3A6E92' },
  { key: 'grey',  value: '#5A6A74' },
]

export const FACE_SHAPES = ['oval', 'round', 'angular']
export const HAIRSTYLES = [
  'short', 'slick', 'sidepart', 'fade', 'longswept', 'buzz', 'curly', 'bald',
  'afro', 'bun', 'ponytail', 'braids', 'waves', 'longstraight',
]
export const FACIAL_HAIRS = ['clean', 'stubble', 'goatee', 'beard']
export const GLASSES_OPTIONS = ['none', 'round', 'square', 'aviator', 'reading']
export const EYEBROW_STYLES = ['neutral', 'arched', 'thick', 'thin']
export const NOSE_SHAPES = ['straight', 'aquiline', 'snub', 'broad']
export const MOUTH_SHAPES = ['neutral', 'thin', 'full', 'wry']
export const JAW_LINES = ['soft', 'square', 'tapered']
export const EYE_SHAPES = ['almond', 'round', 'narrow']

// Wardrobe. `tie` = accepts a tie; `pattern` = accepts fabric patterns;
// `collar` = shows shirt under it.
export const GARMENTS = [
  { key: 'suit',       label: 'Suit',        tie: true,  pattern: true,  collar: true  },
  { key: 'blazer',     label: 'Blazer',      tie: false, pattern: true,  collar: true  },
  { key: 'shirt',      label: 'Shirt',       tie: true,  pattern: false, collar: false },
  { key: 'turtleneck', label: 'Turtleneck',  tie: false, pattern: true,  collar: false },
  { key: 'crewneck',   label: 'Crewneck',    tie: false, pattern: true,  collar: true  },
  { key: 'tee',        label: 'T-shirt',     tie: false, pattern: false, collar: false },
  { key: 'hoodie',     label: 'Hoodie',      tie: false, pattern: false, collar: false },
  { key: 'overcoat',   label: 'Overcoat',    tie: false, pattern: true,  collar: false },
  { key: 'blouse',     label: 'Blouse',      tie: false, pattern: false, collar: false },
  { key: 'dress',      label: 'Dress',       tie: false, pattern: false, collar: false },
]

export const GARMENT_COLOURS = [
  { key: 'charcoal', value: '#2A2E36' },
  { key: 'navy',     value: '#1F2B4A' },
  { key: 'black',    value: '#15171C' },
  { key: 'grey',     value: '#5A5F6A' },
  { key: 'brown',    value: '#5C3F2A' },
  { key: 'blue',     value: '#3A5680' },
  { key: 'burgundy', value: '#5E2430' },
  { key: 'forest',   value: '#2F4A33' },
  { key: 'camel',    value: '#A67C4E' },
  { key: 'cream',    value: '#E4DAC2' },
  { key: 'olive',    value: '#55523A' },
  { key: 'slate',    value: '#46586A' },
]

// Legacy alias — older saves and older callers import SUIT_COLOURS.
export const SUIT_COLOURS = GARMENT_COLOURS.slice(0, 6)

export const PATTERNS = ['solid', 'pinstripe', 'check', 'knit']

export const SHIRT_COLOURS = [
  { key: 'white',  value: '#F2F0EA' },
  { key: 'pale',   value: '#DDE5EC' },
  { key: 'sky',    value: '#B6CCE0' },
  { key: 'pink',   value: '#E6C8C8' },
  { key: 'cream',  value: '#EDE3CE' },
]

export const TIE_OPTIONS = [
  { key: 'none',     value: null,        label: 'Open collar' },
  { key: 'crimson',  value: '#8E1F2C',   label: 'Crimson' },
  { key: 'navy',     value: '#1B2C4A',   label: 'Navy' },
  { key: 'gold',     value: '#EEB765',   label: 'Gold' },
  { key: 'forest',   value: '#2F4A33',   label: 'Forest' },
  { key: 'silver',   value: '#A8AEB8',   label: 'Silver' },
  { key: 'plum',     value: '#5A2E4A',   label: 'Plum' },
  { key: 'pocket',   value: '#EEB765',   label: 'Pocket square', isSquare: true },
]

export const WATCH_OPTIONS = ['none', 'simple', 'classic', 'statement']

const SIZE_PX = { small: 40, medium: 120, large: 240, hero: 400 }

// Torso silhouettes. V-neck shows shirt/skin at the collar; round is a
// crew neckline for knitwear and casual garments.
const TORSO_V = 'M 30 200 L 30 178 Q 30 160 60 152 L 86 146 L 100 156 L 114 146 L 140 152 Q 170 160 170 178 L 170 200 Z'
const TORSO_ROUND = 'M 30 200 L 30 178 Q 30 160 60 152 L 83 147 Q 100 159 117 147 L 140 152 Q 170 160 170 178 L 170 200 Z'

export default function CharacterAvatar({
  appearance = {},
  style = {},
  size = 'medium',
  className = '',
}) {
  // Per-instance ids — SVG ids are document-global, so gradients keyed by
  // anything shared (e.g. size) silently resolve to the first instance on
  // the page and every avatar renders that avatar's colours.
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')

  const px = typeof size === 'number' ? size : (SIZE_PX[size] || 120)
  const a = {
    faceShape:  appearance.faceShape  || 'oval',
    skinTone:   appearance.skinTone   || 'fair',
    hairstyle:  appearance.hairstyle  || 'short',
    hairColour: appearance.hairColour || 'darkbrown',
    eyeColour:  appearance.eyeColour  || 'brown',
    facialHair: appearance.facialHair || 'clean',
    glasses:    appearance.glasses    || 'none',
    eyebrow:    appearance.eyebrow    || 'neutral',
    nose:       appearance.nose       || 'straight',
    mouth:      appearance.mouth      || 'neutral',
    jaw:        appearance.jaw        || 'soft',
    eyeShape:   appearance.eyeShape   || 'almond',
  }
  const s = {
    garment:       style.garment       || 'suit',
    garmentColour: style.garmentColour || style.suitColour || 'charcoal',
    pattern:       style.pattern       || 'solid',
    shirtColour:   style.shirtColour   || 'white',
    tie:           style.tie           || 'navy',
    watch:         style.watch         || 'none',
  }

  const garmentDef = GARMENTS.find(g => g.key === s.garment) || GARMENTS[0]
  const skin    = lookup(SKIN_TONES, a.skinTone)
  const hair    = lookup(HAIR_COLOURS, a.hairColour)
  const eye     = lookup(EYE_COLOURS, a.eyeColour)
  const garment = lookup(GARMENT_COLOURS, s.garmentColour)
  const shirt   = lookup(SHIRT_COLOURS, s.shirtColour)
  const tie     = TIE_OPTIONS.find(t => t.key === s.tie) || TIE_OPTIONS[2]

  const skinShade = shade(skin, -18)
  const hairShade = shade(hair, -22)

  const bgId = `bg${uid}`
  const gradId = `garment${uid}`
  const clipId = `torso${uid}`
  const torsoPath = garmentTorso(garmentDef.key)

  return (
    <svg
      viewBox="0 0 200 200"
      width={px}
      height={px}
      className={className}
      style={{ display: 'block' }}
      aria-label="Character portrait"
    >
      <defs>
        <radialGradient id={bgId} cx="50%" cy="40%" r="70%">
          <stop offset="0%" stopColor="#1A2236" />
          <stop offset="100%" stopColor="#050B13" />
        </radialGradient>
        <linearGradient id={gradId} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={shade(garment, 12)} />
          <stop offset="100%" stopColor={shade(garment, -10)} />
        </linearGradient>
        <clipPath id={clipId}>
          <path d={torsoPath} />
        </clipPath>
      </defs>

      {/* Backdrop */}
      <rect x="0" y="0" width="200" height="200" fill={`url(#${bgId})`} />

      {/* Long-hair fall — behind the neck and face, over nothing */}
      <HairBack kind={a.hairstyle} colour={hair} colourShade={hairShade} />

      {/* Garment (drawn before head so head sits on top) */}
      <Garment
        def={garmentDef}
        garment={garment}
        grad={`url(#${gradId})`}
        clip={`url(#${clipId})`}
        pattern={garmentDef.pattern ? s.pattern : 'solid'}
        shirt={shirt}
        tie={garmentDef.tie ? tie : TIE_OPTIONS[0]}
      />

      {/* Neck */}
      <path d="M 86 138 Q 100 152 114 138 L 116 156 L 84 156 Z" fill={skinShade} />
      {/* Turtleneck collar covers the neck after it's drawn */}
      {garmentDef.key === 'turtleneck' && (
        <g>
          <path d="M 83 136 Q 100 148 117 136 L 118 154 Q 100 164 82 154 Z" fill={shade(garment, 6)} />
          <path d="M 84 140 Q 100 150 116 140" stroke={shade(garment, -12)} strokeWidth="1.2" fill="none" opacity="0.6" />
          <path d="M 84 145 Q 100 155 116 145" stroke={shade(garment, -12)} strokeWidth="1.2" fill="none" opacity="0.6" />
        </g>
      )}

      {/* Head */}
      <Face shape={a.faceShape} skin={skin} skinShade={skinShade} />
      <Ears shape={a.faceShape} skin={skin} skinShade={skinShade} />
      <Jaw kind={a.jaw} skinShade={skinShade} />
      <FacialHair kind={a.facialHair} colour={hair} />
      <Eyes eye={eye} shape={a.eyeShape} />
      <Eyebrows colour={hairShade} kind={a.eyebrow} />
      <Nose kind={a.nose} skinShade={skinShade} />
      <Mouth kind={a.mouth} />

      {/* Hair (top layer) */}
      <Hair kind={a.hairstyle} colour={hair} colourShade={hairShade} faceShape={a.faceShape} />

      {/* Glasses on top */}
      <Glasses kind={a.glasses} />

      {/* Watch on cuff */}
      <Watch kind={s.watch} />
    </svg>
  )
}

function lookup(arr, key) {
  return (arr.find(x => x.key === key) || arr[0]).value
}

function garmentTorso(key) {
  const round = ['turtleneck', 'crewneck', 'tee', 'hoodie', 'dress']
  return round.includes(key) ? TORSO_ROUND : TORSO_V
}

// ─── Body silhouette ─────────────────────────────────────────────────────────
// Live full-body silhouette for the builder. Height in cm scales total figure
// height in pixels linearly (150cm → 180px, 200cm → 280px). Weight in kg scales
// torso width and shoulder span. Skin tone matches the player's chosen tone.
//
// Renders only the body (head excluded) — designed to have a CharacterAvatar
// portrait composited on top of it in the UI.
export function BodySilhouette({
  heightCm = 175,
  weightKg = 75,
  skinTone = 'fair',
  width = 220,
  className = '',
}) {
  const skin = lookup(SKIN_TONES, skinTone)
  const shadow = shade(skin, -22)

  // Total pixel height: 150cm → 180px, 200cm → 280px (2px per cm).
  const figurePx = Math.round(180 + (heightCm - 150) * 2)
  // Build mass: 45kg → 0.7 lean, 130kg → 1.45 broad. Linear.
  const mass = 0.7 + ((Math.max(45, Math.min(130, weightKg)) - 45) / 85) * 0.75

  // SVG canvas. Width fixed; height = figurePx + small headroom.
  const W = 200
  const H = figurePx + 20
  // Centre line
  const cx = 100

  // Geometry — all derived from mass.
  const shoulderHalf = 26 * mass         // shoulder half-span
  const torsoHalf    = 22 * mass         // waist half-span (slightly narrower)
  const hipHalf      = 23 * mass
  const armW         = 6 + 4 * (mass - 1)
  const legW         = 10 + 5 * (mass - 1)

  // Vertical anchors (top at y=0 = top of head placeholder)
  const yNeckTop     = 14
  const yShoulder    = 26
  const yChest       = 50
  const yWaist       = 92
  const yHip         = 118
  const yKnee        = figurePx - 50
  const yFoot        = figurePx
  const yArmEnd      = figurePx - 70

  // Build paths
  const torso = `
    M ${cx - shoulderHalf} ${yShoulder}
    Q ${cx - shoulderHalf - 2} ${yChest} ${cx - torsoHalf} ${yWaist}
    L ${cx - hipHalf} ${yHip}
    L ${cx + hipHalf} ${yHip}
    L ${cx + torsoHalf} ${yWaist}
    Q ${cx + shoulderHalf + 2} ${yChest} ${cx + shoulderHalf} ${yShoulder}
    Z
  `
  const leftLeg = `
    M ${cx - hipHalf + 1} ${yHip}
    L ${cx - hipHalf + 1 - legW * 0.1} ${yKnee}
    L ${cx - hipHalf + 1 - legW * 0.05} ${yFoot}
    L ${cx - 2 - legW * 0.05} ${yFoot}
    L ${cx - 2} ${yKnee}
    L ${cx - 2} ${yHip}
    Z
  `
  const rightLeg = `
    M ${cx + hipHalf - 1} ${yHip}
    L ${cx + hipHalf - 1 + legW * 0.1} ${yKnee}
    L ${cx + hipHalf - 1 + legW * 0.05} ${yFoot}
    L ${cx + 2 + legW * 0.05} ${yFoot}
    L ${cx + 2} ${yKnee}
    L ${cx + 2} ${yHip}
    Z
  `
  const leftArm = `
    M ${cx - shoulderHalf} ${yShoulder + 2}
    Q ${cx - shoulderHalf - 8} ${yChest + 10} ${cx - shoulderHalf - 6} ${yArmEnd}
    L ${cx - shoulderHalf - 6 + armW} ${yArmEnd}
    Q ${cx - shoulderHalf + armW - 4} ${yChest + 10} ${cx - shoulderHalf + armW} ${yShoulder + 2}
    Z
  `
  const rightArm = `
    M ${cx + shoulderHalf} ${yShoulder + 2}
    Q ${cx + shoulderHalf + 8} ${yChest + 10} ${cx + shoulderHalf + 6} ${yArmEnd}
    L ${cx + shoulderHalf + 6 - armW} ${yArmEnd}
    Q ${cx + shoulderHalf - armW + 4} ${yChest + 10} ${cx + shoulderHalf - armW} ${yShoulder + 2}
    Z
  `
  const neck = `
    M ${cx - 9} ${yNeckTop}
    L ${cx - 11} ${yShoulder}
    L ${cx + 11} ${yShoulder}
    L ${cx + 9} ${yNeckTop}
    Z
  `

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={width}
      height={Math.round(width * (H / W))}
      className={className}
      style={{ display: 'block' }}
      aria-label="Body silhouette"
    >
      {/* Legs */}
      <path d={leftLeg}  fill={skin} />
      <path d={rightLeg} fill={skin} />
      {/* Arms (behind torso) */}
      <path d={leftArm}  fill={skin} />
      <path d={rightArm} fill={skin} />
      {/* Torso */}
      <path d={torso} fill={skin} />
      {/* Subtle shadow line down centre */}
      <path d={`M ${cx} ${yChest + 4} L ${cx} ${yWaist - 4}`} stroke={shadow} strokeWidth="1.2" opacity="0.4" />
      {/* Neck */}
      <path d={neck} fill={shadow} opacity="0.85" />
    </svg>
  )
}

// Lighten/darken hex colour by amount (-100..100).
function shade(hex, amt) {
  const h = hex.replace('#', '')
  const r = parseInt(h.slice(0, 2), 16)
  const g = parseInt(h.slice(2, 4), 16)
  const b = parseInt(h.slice(4, 6), 16)
  const f = (c) => Math.max(0, Math.min(255, Math.round(c + (amt / 100) * 255)))
  return '#' + [f(r), f(g), f(b)].map(c => c.toString(16).padStart(2, '0')).join('')
}

// ---------- Wardrobe ----------

function FabricPattern({ pattern, clip, garment }) {
  if (pattern === 'pinstripe') {
    return (
      <g clipPath={clip} opacity="0.14">
        {Array.from({ length: 18 }, (_, i) => (
          <line key={i} x1={32 + i * 8} y1="144" x2={32 + i * 8} y2="200" stroke="#FFFFFF" strokeWidth="0.7" />
        ))}
      </g>
    )
  }
  if (pattern === 'check') {
    return (
      <g clipPath={clip} opacity="0.10">
        {Array.from({ length: 12 }, (_, i) => (
          <line key={`v${i}`} x1={34 + i * 12} y1="144" x2={34 + i * 12} y2="200" stroke="#FFFFFF" strokeWidth="0.8" />
        ))}
        {Array.from({ length: 5 }, (_, i) => (
          <line key={`h${i}`} x1="30" y1={152 + i * 12} x2="170" y2={152 + i * 12} stroke="#FFFFFF" strokeWidth="0.8" />
        ))}
      </g>
    )
  }
  if (pattern === 'knit') {
    return (
      <g clipPath={clip} opacity="0.16">
        {Array.from({ length: 8 }, (_, i) => (
          <path
            key={i}
            d={`M 30 ${154 + i * 6} Q 50 ${151 + i * 6} 70 ${154 + i * 6} T 110 ${154 + i * 6} T 150 ${154 + i * 6} T 190 ${154 + i * 6}`}
            stroke={shade(garment, -30)}
            strokeWidth="1.4"
            fill="none"
          />
        ))}
      </g>
    )
  }
  return null
}

function Garment({ def, garment, grad, clip, pattern, shirt, tie }) {
  const dark = shade(garment, -18)
  const torso = garmentTorso(def.key)

  switch (def.key) {
    case 'suit':
      return (
        <>
          <path d={torso} fill={grad} />
          <FabricPattern pattern={pattern} clip={clip} garment={garment} />
          {/* Shirt V */}
          <path d="M 86 146 L 100 156 L 114 146 L 110 178 L 90 178 Z" fill={shirt} />
          {tie.value && (tie.isSquare ? <PocketSquare colour={tie.value} /> : <Tie colour={tie.value} />)}
          {/* Lapels */}
          <g fill={dark}>
            <path d="M 86 146 L 70 158 L 76 200 L 90 200 L 92 162 Z" />
            <path d="M 114 146 L 130 158 L 124 200 L 110 200 L 108 162 Z" />
          </g>
          <path d="M 30 200 L 170 200" stroke={dark} strokeWidth="1" />
        </>
      )

    case 'blazer':
      return (
        <>
          {/* Under-layer tee */}
          <path d="M 82 146 Q 100 160 118 146 L 118 200 L 82 200 Z" fill={shirt} />
          <path d={torso} fill={grad} />
          <FabricPattern pattern={pattern} clip={clip} garment={garment} />
          {/* Open front reveals the tee */}
          <path d="M 88 148 Q 100 158 112 148 L 116 200 L 84 200 Z" fill={shirt} />
          <path d="M 88 148 Q 100 158 112 148" stroke={shade(shirt, -18)} strokeWidth="0.8" fill="none" opacity="0.5" />
          {/* Slim lapels */}
          <g fill={dark}>
            <path d="M 87 146 L 76 156 L 82 200 L 90 200 L 92 160 Z" />
            <path d="M 113 146 L 124 156 L 118 200 L 110 200 L 108 160 Z" />
          </g>
        </>
      )

    case 'shirt': {
      const collar = shade(shirt, 6)
      return (
        <>
          <path d={torso} fill={shirt} />
          {/* Soft side shading */}
          <path d="M 30 200 L 30 178 Q 30 160 60 152 L 66 150 L 60 200 Z" fill={shade(shirt, -10)} opacity="0.5" />
          <path d="M 170 200 L 170 178 Q 170 160 140 152 L 134 150 L 140 200 Z" fill={shade(shirt, -10)} opacity="0.5" />
          {/* Collar points */}
          <g fill={collar} stroke={shade(shirt, -16)} strokeWidth="0.7">
            <path d="M 86 146 L 100 156 L 92 162 L 84 152 Z" />
            <path d="M 114 146 L 100 156 L 108 162 L 116 152 Z" />
          </g>
          {/* Placket + buttons */}
          <line x1="100" y1="158" x2="100" y2="200" stroke={shade(shirt, -14)} strokeWidth="1" />
          <circle cx="100" cy="168" r="1" fill={shade(shirt, -30)} />
          <circle cx="100" cy="180" r="1" fill={shade(shirt, -30)} />
          <circle cx="100" cy="192" r="1" fill={shade(shirt, -30)} />
          {tie.value && !tie.isSquare && <Tie colour={tie.value} />}
        </>
      )
    }

    case 'turtleneck':
      return (
        <>
          <path d={torso} fill={grad} />
          <FabricPattern pattern={pattern === 'solid' ? 'knit' : pattern} clip={clip} garment={garment} />
        </>
      )

    case 'crewneck':
      return (
        <>
          <path d={torso} fill={grad} />
          <FabricPattern pattern={pattern === 'solid' ? 'knit' : pattern} clip={clip} garment={garment} />
          {/* Shirt collar peeking out */}
          <g fill={shirt} stroke={shade(shirt, -16)} strokeWidth="0.6">
            <path d="M 84 147 L 96 154 L 90 158 L 82 151 Z" />
            <path d="M 116 147 L 104 154 L 110 158 L 118 151 Z" />
          </g>
          {/* Ribbed neckline */}
          <path d="M 83 147 Q 100 159 117 147" stroke={shade(garment, -16)} strokeWidth="2.4" fill="none" />
        </>
      )

    case 'tee':
      return (
        <>
          <path d={torso} fill={grad} />
          {/* Neckline rib */}
          <path d="M 83 147 Q 100 159 117 147" stroke={shade(garment, -20)} strokeWidth="2.2" fill="none" />
          {/* Sleeve seams */}
          <path d="M 58 153 L 54 178" stroke={shade(garment, -14)} strokeWidth="1" opacity="0.6" />
          <path d="M 142 153 L 146 178" stroke={shade(garment, -14)} strokeWidth="1" opacity="0.6" />
        </>
      )

    case 'hoodie':
      return (
        <>
          {/* Hood bulk resting on the shoulders, behind the torso */}
          <path d="M 70 160 Q 64 142 82 138 L 86 150 Q 76 152 78 162 Z" fill={shade(garment, -10)} />
          <path d="M 130 160 Q 136 142 118 138 L 114 150 Q 124 152 122 162 Z" fill={shade(garment, -10)} />
          <path d={torso} fill={grad} />
          {/* Hood rim — sits at the collarbone, well clear of the chin */}
          <path d="M 80 154 Q 100 166 120 154 L 121 160 Q 100 173 79 160 Z" fill={shade(garment, 8)} />
          {/* Drawstrings */}
          <line x1="94" y1="166" x2="92" y2="180" stroke={shade(garment, -34)} strokeWidth="1.4" strokeLinecap="round" />
          <line x1="106" y1="166" x2="108" y2="180" stroke={shade(garment, -34)} strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="92" cy="181" r="1.2" fill={shade(garment, -40)} />
          <circle cx="108" cy="181" r="1.2" fill={shade(garment, -40)} />
        </>
      )

    case 'overcoat':
      return (
        <>
          <path d={torso} fill={grad} />
          <FabricPattern pattern={pattern} clip={clip} garment={garment} />
          {/* Scarf loop */}
          <path d="M 84 144 Q 100 158 116 144 L 118 156 Q 100 170 82 156 Z" fill={shirt} />
          <path d="M 96 162 L 92 200 L 102 200 L 104 164 Z" fill={shade(shirt, -8)} />
          {/* Broad lapels */}
          <g fill={dark}>
            <path d="M 84 146 L 64 162 L 74 200 L 92 200 L 94 166 Z" />
            <path d="M 116 146 L 136 162 L 126 200 L 108 200 L 106 166 Z" />
          </g>
          {/* Top button */}
          <circle cx="100" cy="186" r="1.6" fill={shade(garment, -35)} />
        </>
      )

    case 'blouse':
      return (
        <>
          <path d={torso} fill={grad} />
          {/* Soft V-neck drape */}
          <path d="M 86 146 L 100 162 L 114 146" stroke={shade(garment, -14)} strokeWidth="1.2" fill="none" opacity="0.7" />
          <path d="M 78 158 Q 84 176 82 200" stroke={shade(garment, -12)} strokeWidth="1" fill="none" opacity="0.5" />
          <path d="M 122 158 Q 116 176 118 200" stroke={shade(garment, -12)} strokeWidth="1" fill="none" opacity="0.5" />
          <path d="M 94 168 Q 100 172 106 168" stroke={shade(garment, -12)} strokeWidth="1" fill="none" opacity="0.4" />
        </>
      )

    case 'dress':
      return (
        <>
          <path d={torso} fill={grad} />
          {/* Neckline */}
          <path d="M 83 147 Q 100 160 117 147" stroke={shade(garment, -18)} strokeWidth="1.4" fill="none" opacity="0.8" />
          {/* Darts */}
          <path d="M 88 164 L 86 200" stroke={shade(garment, -14)} strokeWidth="0.9" opacity="0.5" />
          <path d="M 112 164 L 114 200" stroke={shade(garment, -14)} strokeWidth="0.9" opacity="0.5" />
          {/* Fine necklace */}
          <path d="M 90 150 Q 100 162 110 150" stroke="#EEB765" strokeWidth="0.9" fill="none" />
          <circle cx="100" cy="161" r="1.4" fill="#EEB765" />
        </>
      )

    default:
      return <path d={torso} fill={grad} />
  }
}

function Tie({ colour }) {
  return (
    <g>
      <path d="M 96 154 L 104 154 L 106 162 L 100 168 L 94 162 Z" fill={shade(colour, -10)} />
      <path d="M 94 162 L 106 162 L 112 200 L 88 200 Z" fill={colour} />
    </g>
  )
}

function PocketSquare({ colour }) {
  return (
    <g>
      <rect x="118" y="172" width="14" height="6" fill={colour} />
      <path d="M 119 172 L 122 169 L 124 172 L 127 169 L 129 172" stroke={colour} strokeWidth="2" fill="none" />
    </g>
  )
}

// ---------- Head sub-renderers ----------

function Face({ shape, skin, skinShade }) {
  if (shape === 'round') {
    return (
      <>
        <ellipse cx="100" cy="92" rx="38" ry="42" fill={skin} />
        <ellipse cx="100" cy="104" rx="36" ry="14" fill={skinShade} opacity="0.18" />
      </>
    )
  }
  if (shape === 'angular') {
    return (
      <>
        <path
          d="M 100 50 L 134 64 L 138 98 L 124 130 L 100 142 L 76 130 L 62 98 L 66 64 Z"
          fill={skin}
        />
        <path d="M 76 130 L 100 142 L 124 130 L 118 132 L 100 144 L 82 132 Z" fill={skinShade} opacity="0.4" />
      </>
    )
  }
  // oval
  return (
    <>
      <ellipse cx="100" cy="94" rx="34" ry="44" fill={skin} />
      <ellipse cx="100" cy="118" rx="22" ry="12" fill={skinShade} opacity="0.18" />
    </>
  )
}

function Ears({ shape, skin, skinShade }) {
  const xL = shape === 'round' ? 62 : shape === 'angular' ? 60 : 66
  const xR = 200 - xL
  return (
    <>
      <ellipse cx={xL} cy="100" rx="6" ry="10" fill={skin} />
      <ellipse cx={xR} cy="100" rx="6" ry="10" fill={skin} />
      <ellipse cx={xL + 1} cy="102" rx="2.5" ry="5" fill={skinShade} opacity="0.5" />
      <ellipse cx={xR - 1} cy="102" rx="2.5" ry="5" fill={skinShade} opacity="0.5" />
    </>
  )
}

function Eyes({ eye, shape = 'almond' }) {
  let rx = 5.4, ry = 3.4
  if (shape === 'round')  { rx = 4.6; ry = 4.4 }
  if (shape === 'narrow') { rx = 5.6; ry = 2.3 }
  const irisR = Math.min(ry, 2.7)
  return (
    <g>
      <ellipse cx="86"  cy="92" rx={rx} ry={ry} fill="#FFFFFF" />
      <ellipse cx="114" cy="92" rx={rx} ry={ry} fill="#FFFFFF" />
      {/* Iris with darker rim for depth */}
      <circle cx="86"  cy="92" r={irisR} fill={eye} stroke={shade(eye, -22)} strokeWidth="0.5" />
      <circle cx="114" cy="92" r={irisR} fill={eye} stroke={shade(eye, -22)} strokeWidth="0.5" />
      {/* Pupil */}
      <circle cx="86"  cy="92" r={irisR * 0.45} fill="#141414" />
      <circle cx="114" cy="92" r={irisR * 0.45} fill="#141414" />
      {/* Catchlight */}
      <circle cx="86.8"  cy="91.1" r="0.75" fill="#FFFFFF" />
      <circle cx="114.8" cy="91.1" r="0.75" fill="#FFFFFF" />
      {/* Upper lash line */}
      <path d={`M ${86 - rx} 91 Q 86 ${92 - ry - 1.2} ${86 + rx} 91`} stroke="#1A1410" strokeWidth="0.8" fill="none" opacity="0.55" />
      <path d={`M ${114 - rx} 91 Q 114 ${92 - ry - 1.2} ${114 + rx} 91`} stroke="#1A1410" strokeWidth="0.8" fill="none" opacity="0.55" />
    </g>
  )
}

function Eyebrows({ colour, kind = 'neutral' }) {
  const sw = kind === 'thick' ? 3.4 : kind === 'thin' ? 1.6 : 2.4
  let leftPath, rightPath
  if (kind === 'arched') {
    leftPath  = 'M 80 83 Q 86 76 92 83'
    rightPath = 'M 108 83 Q 114 76 120 83'
  } else {
    leftPath  = 'M 80 82 Q 86 79 92 82'
    rightPath = 'M 108 82 Q 114 79 120 82'
  }
  return (
    <g stroke={colour} strokeWidth={sw} strokeLinecap="round" fill="none">
      <path d={leftPath} />
      <path d={rightPath} />
    </g>
  )
}

function Nose({ kind = 'straight', skinShade }) {
  if (kind === 'aquiline') {
    return (
      <path d="M 100 94 Q 95 106 100 114 Q 105 112 103 108" stroke={skinShade} strokeWidth="1.4" fill="none" strokeLinecap="round" />
    )
  }
  if (kind === 'snub') {
    return (
      <path d="M 100 100 Q 97 110 100 112 Q 103 110 100 100" stroke={skinShade} strokeWidth="1.4" fill="none" strokeLinecap="round" />
    )
  }
  if (kind === 'broad') {
    return (
      <g stroke={skinShade} strokeWidth="1.4" fill="none" strokeLinecap="round">
        <path d="M 100 96 Q 94 110 100 114 Q 106 110 100 96" />
        <path d="M 96 113 Q 100 115 104 113" />
      </g>
    )
  }
  // straight
  return (
    <path d="M 100 96 Q 96 108 100 112 Q 104 110 102 108" stroke={skinShade} strokeWidth="1.4" fill="none" strokeLinecap="round" />
  )
}

function Mouth({ kind = 'neutral' }) {
  if (kind === 'thin') {
    return <path d="M 92 122 L 108 122" stroke="#5A2E2A" strokeWidth="1.6" fill="none" strokeLinecap="round" />
  }
  if (kind === 'full') {
    return (
      <g>
        <path d="M 90 121 Q 100 128 110 121 Q 100 125 90 121 Z" fill="#8E3a36" />
        <path d="M 92 121 Q 100 117 108 121" stroke="#5A2E2A" strokeWidth="1.2" fill="none" />
      </g>
    )
  }
  if (kind === 'wry') {
    return <path d="M 92 122 Q 100 126 108 120" stroke="#5A2E2A" strokeWidth="1.6" fill="none" strokeLinecap="round" />
  }
  // neutral
  return <path d="M 92 122 Q 100 126 108 122" stroke="#5A2E2A" strokeWidth="1.6" fill="none" strokeLinecap="round" />
}

function Jaw({ kind = 'soft', skinShade }) {
  if (kind === 'square') {
    return <path d="M 76 130 Q 100 146 124 130 L 122 134 Q 100 148 78 134 Z" fill={skinShade} opacity="0.22" />
  }
  if (kind === 'tapered') {
    return <path d="M 84 128 Q 100 144 116 128 L 114 132 Q 100 142 86 132 Z" fill={skinShade} opacity="0.22" />
  }
  return null
}

function FacialHair({ kind, colour }) {
  if (kind === 'clean') return null
  if (kind === 'stubble') {
    return (
      <g fill={colour} opacity="0.28">
        <ellipse cx="100" cy="124" rx="20" ry="6" />
        <rect x="78" y="108" width="44" height="18" rx="9" />
      </g>
    )
  }
  if (kind === 'goatee') {
    return (
      <path d="M 92 122 Q 100 138 108 122 Q 110 134 100 138 Q 90 134 92 122 Z" fill={colour} />
    )
  }
  // full beard
  return (
    <g fill={colour}>
      <path d="M 70 102 Q 72 134 100 142 Q 128 134 130 102 Q 124 122 100 124 Q 76 122 70 102 Z" />
    </g>
  )
}

// Long-hair fall rendered behind the face and garment collar region so
// cheeks and shoulders read correctly. Only long styles have a back layer.
function HairBack({ kind, colour, colourShade }) {
  switch (kind) {
    case 'waves':
      return (
        <g fill={colour}>
          <path d="M 58 78 Q 50 118 58 150 Q 66 158 74 150 Q 68 116 72 84 Z" />
          <path d="M 142 78 Q 150 118 142 150 Q 134 158 126 150 Q 132 116 128 84 Z" />
          <path d="M 60 96 Q 56 124 62 146" stroke={colourShade} strokeWidth="1.4" fill="none" opacity="0.5" />
          <path d="M 140 96 Q 144 124 138 146" stroke={colourShade} strokeWidth="1.4" fill="none" opacity="0.5" />
        </g>
      )
    case 'longstraight':
      return (
        <g fill={colour}>
          <path d="M 60 74 L 56 152 Q 64 158 72 152 L 72 82 Z" />
          <path d="M 140 74 L 144 152 Q 136 158 128 152 L 128 82 Z" />
          <path d="M 62 90 L 60 148" stroke={colourShade} strokeWidth="1" fill="none" opacity="0.45" />
          <path d="M 138 90 L 140 148" stroke={colourShade} strokeWidth="1" fill="none" opacity="0.45" />
        </g>
      )
    case 'braids':
      return (
        <g fill={colour}>
          <path d="M 62 76 L 58 148 Q 64 154 70 148 L 70 84 Z" />
          <path d="M 138 76 L 142 148 Q 136 154 130 148 L 130 84 Z" />
          {/* Braid segments */}
          {[92, 104, 116, 128, 140].map(y => (
            <g key={y} stroke={colourShade} strokeWidth="1.1" opacity="0.6">
              <path d={`M 58 ${y} Q 64 ${y + 3} 70 ${y}`} fill="none" />
              <path d={`M 130 ${y} Q 136 ${y + 3} 142 ${y}`} fill="none" />
            </g>
          ))}
        </g>
      )
    case 'ponytail':
      return (
        <g fill={colour}>
          <path d="M 128 70 Q 148 84 144 120 Q 141 138 134 148 Q 128 144 130 130 Q 136 104 124 82 Z" />
          <path d="M 138 96 Q 141 118 134 140" stroke={colourShade} strokeWidth="1.2" fill="none" opacity="0.5" />
        </g>
      )
    case 'afro':
      return (
        <g fill={colour}>
          <ellipse cx="64" cy="92" rx="13" ry="18" />
          <ellipse cx="136" cy="92" rx="13" ry="18" />
        </g>
      )
    default:
      return null
  }
}

function Hair({ kind, colour, colourShade, faceShape }) {
  if (kind === 'bald' || kind === 'buzz') {
    if (kind === 'buzz') {
      return (
        <path
          d="M 66 70 Q 100 44 134 70 Q 132 60 100 50 Q 68 60 66 70 Z"
          fill={colour}
          opacity="0.85"
        />
      )
    }
    return null
  }
  switch (kind) {
    case 'short':
      return (
        <path
          d="M 64 76 Q 70 46 100 44 Q 130 46 136 76 Q 132 60 118 56 Q 110 64 100 62 Q 90 64 82 56 Q 68 60 64 76 Z"
          fill={colour}
        />
      )
    case 'slick':
      return (
        <>
          <path
            d="M 64 80 Q 60 50 100 44 Q 140 50 136 80 Q 134 64 124 62 Q 116 76 100 70 Q 84 76 76 62 Q 66 64 64 80 Z"
            fill={colour}
          />
          <path d="M 70 70 Q 100 56 132 72" stroke={colourShade} strokeWidth="2" fill="none" />
        </>
      )
    case 'sidepart':
      return (
        <>
          <path
            d="M 64 78 Q 64 46 100 44 Q 138 48 136 80 Q 130 56 110 58 Q 100 70 84 60 Q 68 62 64 78 Z"
            fill={colour}
          />
          <path d="M 92 56 Q 110 56 130 70" stroke={colourShade} strokeWidth="1.6" fill="none" />
        </>
      )
    case 'fade':
      return (
        <>
          <path
            d="M 72 70 Q 76 48 100 46 Q 124 48 128 70 Q 124 56 100 54 Q 76 56 72 70 Z"
            fill={colour}
          />
          <path d="M 72 84 Q 100 76 128 84" stroke={colour} strokeWidth="1.2" opacity="0.4" fill="none" />
        </>
      )
    case 'longswept':
      return (
        <path
          d="M 56 86 Q 50 50 100 42 Q 150 50 144 92 Q 138 70 124 66 Q 118 92 92 88 Q 70 86 64 96 Q 58 92 56 86 Z"
          fill={colour}
        />
      )
    case 'curly':
      return (
        <g fill={colour}>
          <ellipse cx="74" cy="64" rx="12" ry="11" />
          <ellipse cx="92" cy="54" rx="13" ry="12" />
          <ellipse cx="110" cy="54" rx="13" ry="12" />
          <ellipse cx="128" cy="64" rx="12" ry="11" />
          <ellipse cx="68" cy="80" rx="10" ry="10" />
          <ellipse cx="134" cy="80" rx="10" ry="10" />
        </g>
      )
    case 'afro':
      return (
        <g fill={colour}>
          <path d="M 58 84 Q 52 40 100 34 Q 148 40 142 84 Q 144 60 128 52 Q 114 44 100 46 Q 86 44 72 52 Q 56 60 58 84 Z" />
          <ellipse cx="100" cy="52" rx="44" ry="22" />
          <ellipse cx="70" cy="66" rx="16" ry="16" />
          <ellipse cx="130" cy="66" rx="16" ry="16" />
        </g>
      )
    case 'bun':
      return (
        <>
          <path
            d="M 64 78 Q 62 48 100 44 Q 138 48 136 78 Q 132 58 100 56 Q 68 58 64 78 Z"
            fill={colour}
          />
          <circle cx="100" cy="40" r="11" fill={colour} />
          <path d="M 92 40 Q 100 34 108 40" stroke={colourShade} strokeWidth="1.2" fill="none" opacity="0.6" />
        </>
      )
    case 'ponytail':
      return (
        <>
          <path
            d="M 64 78 Q 62 46 100 44 Q 138 46 136 78 Q 130 56 100 54 Q 70 56 64 78 Z"
            fill={colour}
          />
          <path d="M 118 52 Q 130 56 132 68" stroke={colourShade} strokeWidth="1.6" fill="none" opacity="0.6" />
        </>
      )
    case 'braids':
      return (
        <g fill={colour}>
          <path d="M 62 80 Q 60 46 100 44 Q 140 46 138 80 Q 132 56 100 54 Q 68 56 62 80 Z" />
          {[76, 86, 96, 106, 116, 126].map(x => (
            <path key={x} d={`M ${x} 50 Q ${x + 2} 58 ${x} 66`} stroke={colourShade} strokeWidth="1.2" fill="none" opacity="0.65" />
          ))}
        </g>
      )
    case 'waves':
      return (
        <path
          d="M 58 84 Q 54 46 100 42 Q 146 46 142 84 Q 138 62 122 58 Q 110 66 100 64 Q 90 66 78 58 Q 62 62 58 84 Z"
          fill={colour}
        />
      )
    case 'longstraight':
      return (
        <path
          d="M 60 82 Q 58 46 100 43 Q 142 46 140 82 Q 134 58 100 56 Q 66 58 60 82 Z"
          fill={colour}
        />
      )
    default:
      return null
  }
}

function Glasses({ kind }) {
  if (kind === 'none') return null
  const stroke = kind === 'reading' ? '#8a6a3a' : '#1a1a22'
  const lens = 'rgba(226, 238, 252, 0.09)'
  if (kind === 'round') {
    return (
      <g stroke={stroke} strokeWidth="1.6" fill={lens}>
        <circle cx="86" cy="92" r="9" />
        <circle cx="114" cy="92" r="9" />
        <line x1="95" y1="92" x2="105" y2="92" fill="none" />
      </g>
    )
  }
  if (kind === 'square') {
    return (
      <g stroke={stroke} strokeWidth="1.6" fill={lens}>
        <rect x="76" y="85" width="20" height="14" rx="4.5" />
        <rect x="104" y="85" width="20" height="14" rx="4.5" />
        <line x1="96" y1="91" x2="104" y2="91" fill="none" />
      </g>
    )
  }
  if (kind === 'aviator') {
    return (
      <g stroke={stroke} strokeWidth="1.4" fill={lens}>
        <path d="M 76 88 Q 76 102 86 102 Q 96 102 96 90 Q 96 86 76 88 Z" />
        <path d="M 124 88 Q 124 102 114 102 Q 104 102 104 90 Q 104 86 124 88 Z" />
        <line x1="96" y1="90" x2="104" y2="90" fill="none" />
      </g>
    )
  }
  // reading — thinner, lower
  return (
    <g stroke={stroke} strokeWidth="1.3" fill={lens}>
      <ellipse cx="86" cy="94" rx="8" ry="6" />
      <ellipse cx="114" cy="94" rx="8" ry="6" />
      <line x1="94" y1="94" x2="106" y2="94" fill="none" />
    </g>
  )
}

function Watch({ kind }) {
  if (kind === 'none') return null
  // Drawn on lower-left wrist area (bottom corner of suit).
  const cx = 46, cy = 192
  if (kind === 'simple') {
    return (
      <g>
        <rect x={cx - 5} y={cy - 5} width="10" height="10" rx="2" fill="#1a1a22" stroke="#888" strokeWidth="0.6" />
        <rect x={cx - 3} y={cy - 3} width="6" height="6" fill="#2a3040" />
      </g>
    )
  }
  if (kind === 'classic') {
    return (
      <g>
        <circle cx={cx} cy={cy} r="6" fill="#E8DAB5" stroke="#8a6a3a" strokeWidth="0.8" />
        <circle cx={cx} cy={cy} r="3.5" fill="#F4ECD2" />
        <line x1={cx} y1={cy} x2={cx + 2} y2={cy - 2} stroke="#3a2a18" strokeWidth="0.8" />
      </g>
    )
  }
  // statement
  return (
    <g>
      <circle cx={cx} cy={cy} r="7" fill="#EEB765" stroke="#1a1410" strokeWidth="1" />
      <circle cx={cx} cy={cy} r="4.5" fill="#15171C" />
      <circle cx={cx} cy={cy} r="1" fill="#EEB765" />
    </g>
  )
}
