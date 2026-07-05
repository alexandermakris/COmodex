import React, { useState, useMemo, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import CharacterAvatar, {
  BodySilhouette,
  SKIN_TONES,
  HAIR_COLOURS,
  EYE_COLOURS,
  FACE_SHAPES,
  HAIRSTYLES,
  FACIAL_HAIRS,
  GLASSES_OPTIONS,
  EYEBROW_STYLES,
  NOSE_SHAPES,
  MOUTH_SHAPES,
  JAW_LINES,
  EYE_SHAPES,
  GARMENTS,
  GARMENT_COLOURS,
  PATTERNS,
  SHIRT_COLOURS,
  TIE_OPTIONS,
  WATCH_OPTIONS,
} from '../shared/CharacterAvatar.jsx'

// ============================================================
// COmodex — Quick Life: Character Builder
// 4-stage flow: Appearance · Body · Style · Attributes.
// All copy is original.
// ============================================================

const STAGES = [
  { key: 'appearance', label: 'Appearance' },
  { key: 'body',       label: 'Body' },
  { key: 'style',      label: 'Style' },
  { key: 'attributes', label: 'Attributes' },
]

const HAIRSTYLE_LABELS = {
  short:        'Short Crop',
  slick:        'Slick Back',
  sidepart:     'Side Part',
  fade:         'Tight Fade',
  longswept:    'Long Swept',
  buzz:         'Buzz Cut',
  curly:        'Curls',
  bald:         'Clean Shave',
  afro:         'Afro',
  bun:          'Top Bun',
  ponytail:     'Ponytail',
  braids:       'Braids',
  waves:        'Shoulder Waves',
  longstraight: 'Long Straight',
}

const PATTERN_LABELS = {
  solid:     'Solid',
  pinstripe: 'Pinstripe',
  check:     'Check',
  knit:      'Knit',
}

// One-tap wardrobe looks. Each applies a full style in one click.
const WARDROBE_PRESETS = [
  { key: 'partner',  label: 'The Partner',  style: { garment: 'suit',       garmentColour: 'charcoal', pattern: 'pinstripe', shirtColour: 'white', tie: 'crimson', watch: 'statement' } },
  { key: 'founder',  label: 'The Founder',  style: { garment: 'turtleneck', garmentColour: 'black',    pattern: 'solid',     shirtColour: 'white', tie: 'none',    watch: 'classic' } },
  { key: 'desk',     label: 'Desk Casual',  style: { garment: 'crewneck',   garmentColour: 'navy',     pattern: 'solid',     shirtColour: 'white', tie: 'none',    watch: 'simple' } },
  { key: 'offduty',  label: 'Off Duty',     style: { garment: 'hoodie',     garmentColour: 'grey',     pattern: 'solid',     shirtColour: 'white', tie: 'none',    watch: 'none' } },
  { key: 'editor',   label: 'The Editor',   style: { garment: 'overcoat',   garmentColour: 'camel',    pattern: 'solid',     shirtColour: 'cream', tie: 'none',    watch: 'classic' } },
  { key: 'closer',   label: 'The Closer',   style: { garment: 'blazer',     garmentColour: 'burgundy', pattern: 'check',     shirtColour: 'cream', tie: 'none',    watch: 'statement' } },
]

const FACE_LABELS         = { oval: 'Oval', round: 'Round', angular: 'Angular' }
const FACIAL_HAIR_LABELS  = { clean: 'Clean Shaven', stubble: 'Stubble', goatee: 'Goatee', beard: 'Full Beard' }
const GLASSES_LABELS      = { none: 'None', round: 'Classic Round', square: 'Modern Square', aviator: 'Aviator', reading: 'Reading' }
const WATCH_LABELS        = { none: 'Bare Wrist', simple: 'Steel Sport', classic: 'Dress Piece', statement: 'Statement Gold' }
const EYEBROW_LABELS      = { neutral: 'Neutral', arched: 'Arched', thick: 'Thick', thin: 'Thin' }
const NOSE_LABELS         = { straight: 'Straight', aquiline: 'Aquiline', snub: 'Snub', broad: 'Broad' }
const MOUTH_LABELS        = { neutral: 'Neutral', thin: 'Thin', full: 'Full', wry: 'Wry' }
const JAW_LABELS          = { soft: 'Soft', square: 'Square', tapered: 'Tapered' }
const EYE_SHAPE_LABELS    = { almond: 'Almond', round: 'Round', narrow: 'Narrow' }

// --- Attributes ---
const ATTR_KEYS = ['instinct', 'analytical', 'people', 'risk', 'composure', 'ambition']
const ATTR_META = {
  instinct:   { label: 'Trading Instinct', sub: 'Gut feel on the tape' },
  analytical: { label: 'Analytical Power', sub: 'Research, models, numbers' },
  people:     { label: 'People Skills',    sub: 'Networking, charm, brokers' },
  risk:       { label: 'Risk Tolerance',   sub: 'Boldness with size' },
  composure:  { label: 'Composure',        sub: 'Holding nerve under fire' },
  ambition:   { label: 'Ambition',         sub: 'Hunger to climb' },
}
const ATTR_MIN = 40
const ATTR_MAX = 99
const ATTR_POOL = 360 // average 60

const PRESETS = {
  cowboy:     { instinct: 88, analytical: 50, people: 60, risk: 92, composure: 40, ambition: 70 },
  strategist: { instinct: 60, analytical: 92, people: 55, risk: 50, composure: 88, ambition: 65 },
  rainmaker:  { instinct: 65, analytical: 55, people: 95, risk: 60, composure: 65, ambition: 90 },
  quant:      { instinct: 55, analytical: 96, people: 50, risk: 50, composure: 92, ambition: 65 },
  balanced:   { instinct: 60, analytical: 60, people: 60, risk: 60, composure: 60, ambition: 60 },
}

const PRESET_BUTTONS = [
  { key: 'cowboy',     label: 'The Cowboy' },
  { key: 'strategist', label: 'The Strategist' },
  { key: 'rainmaker',  label: 'The Rainmaker' },
  { key: 'quant',      label: 'The Quant' },
  { key: 'balanced',   label: 'The All-Rounder' },
  { key: 'custom',     label: 'Custom' },
]

const PRONOUNS = ['he/him', 'she/her', 'they/them']
const AGES = [22, 24, 28]

// Body ranges
const HEIGHT_MIN = 150
const HEIGHT_MAX = 200
const WEIGHT_MIN = 45
const WEIGHT_MAX = 130

// ------------------------------------------------------------
// Helpers
// ------------------------------------------------------------

function clampAttr(n) {
  return Math.max(ATTR_MIN, Math.min(ATTR_MAX, Math.round(n)))
}

function scaleToPool(stats, pool = ATTR_POOL) {
  const keys = Object.keys(stats)
  let working = keys.map(k => clampAttr(stats[k]))
  let total = working.reduce((a, b) => a + b, 0)
  let attempts = 0
  while (total !== pool && attempts < 50) {
    const diff = pool - total
    const step = diff > 0 ? 1 : -1
    const order = working
      .map((v, i) => [v, i])
      .sort((a, b) => (step > 0 ? b[0] - a[0] : a[0] - b[0]))
    let placed = 0
    for (const [, i] of order) {
      if (placed >= Math.abs(diff)) break
      const next = working[i] + step
      if (next >= ATTR_MIN && next <= ATTR_MAX) {
        working[i] = next
        placed += 1
      }
    }
    total = working.reduce((a, b) => a + b, 0)
    attempts += 1
    if (placed === 0) break
  }
  const out = {}
  keys.forEach((k, i) => { out[k] = working[i] })
  return out
}

function detectTraderType(s) {
  const high = (k, t = 80) => s[k] >= t
  const low  = (k, t = 50) => s[k] <= t
  if (high('risk') && low('composure', 55) && high('instinct', 70)) return 'The Gunslinger'
  if (high('instinct') && high('risk'))                              return 'The Cowboy'
  if (high('analytical') && high('composure'))                       return 'The Quant'
  if (high('analytical') && high('composure', 70))                   return 'The Strategist'
  if (high('people') && high('ambition'))                            return 'The Rainmaker'
  if (high('composure', 78) && high('people', 70))                   return 'The Diplomat'
  if (high('ambition') && high('risk'))                              return 'The Climber'
  if (high('analytical') && low('people', 55))                       return 'The Loner Quant'
  const vals = Object.values(s)
  const avg = vals.reduce((a, b) => a + b, 0) / vals.length
  const spread = Math.max(...vals) - Math.min(...vals)
  if (spread <= 12 && avg >= 55) return 'The All-Rounder'
  return 'The Up-and-Comer'
}

function traderTypeToPersonality(type) {
  switch (type) {
    case 'The Cowboy':
    case 'The Gunslinger':
    case 'The Climber':
      return 'shark'
    case 'The Strategist':
    case 'The Quant':
    case 'The Loner Quant':
      return 'strategist'
    case 'The Rainmaker':
    case 'The Diplomat':
      return 'charmer'
    case 'The All-Rounder':
      return 'opportunist'
    default:
      return 'charmer'
  }
}

const GRADE_TIERS = [
  { min: 95, label: 'S',  colour: '#F2C75A' },
  { min: 90, label: 'A+', colour: '#C8A84B' },
  { min: 85, label: 'A',  colour: '#C8A84B' },
  { min: 80, label: 'A-', colour: '#B8983F' },
  { min: 75, label: 'B+', colour: '#7CC07A' },
  { min: 70, label: 'B',  colour: '#7CC07A' },
  { min: 65, label: 'B-', colour: '#5DA85B' },
  { min: 60, label: 'C+', colour: '#C7C77A' },
  { min: 55, label: 'C',  colour: '#C7B45A' },
  { min: 50, label: 'C-', colour: '#C09060' },
  { min: 0,  label: 'D',  colour: '#A0606E' },
]

function gradeFor(avg) {
  for (const t of GRADE_TIERS) if (avg >= t.min) return t
  return GRADE_TIERS[GRADE_TIERS.length - 1]
}

function statBarColour(value) {
  if (value >= 92) return '#C8A84B'
  if (value >= 78) return '#5DA85B'
  if (value >= 62) return '#C7B45A'
  if (value >= 50) return '#C08C50'
  return '#A04848'
}

// ------------------------------------------------------------
// Main component
// ------------------------------------------------------------

export default function CharacterCreation({ onBegin, onBack }) {
  const [stage, setStage] = useState(0)

  // Appearance — extended
  const [appearance, setAppearance] = useState({
    faceShape:  'oval',
    skinTone:   'fair',
    hairstyle:  'short',
    hairColour: 'darkbrown',
    eyeColour:  'brown',
    facialHair: 'clean',
    glasses:    'none',
    eyebrow:    'neutral',
    nose:       'straight',
    mouth:      'neutral',
    jaw:        'soft',
    eyeShape:   'almond',
  })

  // Style
  const [style, setStyle] = useState({
    garment:       'suit',
    garmentColour: 'charcoal',
    pattern:       'solid',
    shirtColour:   'white',
    tie:           'navy',
    watch:         'simple',
  })

  // Body + identity (folded into Body stage)
  const [name, setName] = useState('Alex Morgan')
  const [pronouns, setPronouns] = useState('they/them')
  const [ageStart, setAgeStart] = useState(22)
  const [heightCm, setHeightCm] = useState(178)
  const [weightKg, setWeightKg] = useState(75)

  // Attributes
  const [attributes, setAttributes] = useState(() => scaleToPool(PRESETS.balanced))
  const [activePreset, setActivePreset] = useState('balanced')

  const total = useMemo(
    () => Object.values(attributes).reduce((a, b) => a + b, 0),
    [attributes],
  )
  const remaining = ATTR_POOL - total
  const overall = useMemo(() => Math.round(total / ATTR_KEYS.length), [total])
  const grade = useMemo(() => gradeFor(overall), [overall])
  const traderType = useMemo(() => detectTraderType(attributes), [attributes])

  const setAttr = useCallback((key, value) => {
    setActivePreset('custom')
    setAttributes(prev => {
      const v = clampAttr(value)
      const others = ATTR_KEYS.reduce((s, k) => k === key ? s : s + prev[k], 0)
      const maxAllowed = Math.min(ATTR_MAX, ATTR_POOL - others)
      return { ...prev, [key]: Math.max(ATTR_MIN, Math.min(maxAllowed, v)) }
    })
  }, [])

  const bumpAttr = useCallback((key, delta) => {
    setAttributes(prev => {
      const cur = prev[key]
      const next = clampAttr(cur + delta)
      const others = ATTR_KEYS.reduce((s, k) => k === key ? s : s + prev[k], 0)
      const maxAllowed = Math.min(ATTR_MAX, ATTR_POOL - others)
      const final = Math.max(ATTR_MIN, Math.min(maxAllowed, next))
      if (final === cur) return prev
      return { ...prev, [key]: final }
    })
    setActivePreset('custom')
  }, [])

  const applyPreset = useCallback((presetKey) => {
    if (presetKey === 'custom') { setActivePreset('custom'); return }
    const preset = PRESETS[presetKey]
    if (!preset) return
    setAttributes(scaleToPool(preset))
    setActivePreset(presetKey)
  }, [])

  const canAdvance = useMemo(() => {
    if (stage === 0) return true
    if (stage === 1) return name.trim().length > 0
    if (stage === 2) return true
    if (stage === 3) return remaining === 0
    return true
  }, [stage, name, remaining])

  const next = () => {
    if (!canAdvance) return
    if (stage < STAGES.length - 1) setStage(stage + 1)
    else finish()
  }
  const back = () => {
    if (stage === 0) onBack && onBack()
    else setStage(stage - 1)
  }

  const randomise = useCallback(() => {
    const r = (arr) => arr[Math.floor(Math.random() * arr.length)]
    setAppearance({
      faceShape:  r(FACE_SHAPES),
      skinTone:   r(SKIN_TONES).key,
      hairstyle:  r(HAIRSTYLES),
      hairColour: r(HAIR_COLOURS).key,
      eyeColour:  r(EYE_COLOURS).key,
      facialHair: r(FACIAL_HAIRS),
      glasses:    r(GLASSES_OPTIONS),
      eyebrow:    r(EYEBROW_STYLES),
      nose:       r(NOSE_SHAPES),
      mouth:      r(MOUTH_SHAPES),
      jaw:        r(JAW_LINES),
      eyeShape:   r(EYE_SHAPES),
    })
    const garment = r(GARMENTS)
    setStyle({
      garment:       garment.key,
      garmentColour: r(GARMENT_COLOURS).key,
      pattern:       garment.pattern ? r(PATTERNS) : 'solid',
      shirtColour:   r(SHIRT_COLOURS).key,
      tie:           garment.tie ? r(TIE_OPTIONS).key : 'none',
      watch:         r(WATCH_OPTIONS),
    })
  }, [])

  const finish = () => {
    const personality = traderTypeToPersonality(traderType)
    const character = {
      // Identity
      name: name.trim(),
      pronouns,
      age: ageStart,
      ageStart,
      // Body
      heightCm,
      weightKg,
      // Visual
      appearance: { ...appearance },
      style: { ...style },
      portrait: { kind: 'svg-avatar', appearance, style },
      // Stats
      attributes: { ...attributes },
      overallRating: overall,
      traderType,
      personality,
    }
    onBegin && onBegin(character)
  }

  return (
    <div className="min-h-screen bg-[#0A0E1A] text-[#F7FAFC] flex flex-col">
      {/* Header */}
      <div className="px-5 sm:px-8 pt-6 pb-3 border-b border-[#2D3748]/60">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div>
            <div className="text-[10px] tracking-[0.4em] text-[#C8A84B]">QUICK LIFE  ·  TRADER BUILD</div>
            <h1
              className="text-2xl sm:text-3xl mt-1"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              Forge Your Trader
            </h1>
          </div>
          <div className="flex items-center gap-4">
            {stage <= 2 && (
              <button
                onClick={randomise}
                className="px-4 py-2 rounded-lg border border-[#2D3748] text-[#A0AEC0] text-xs uppercase tracking-[0.18em] hover:border-[#C8A84B]/60 hover:text-[#C8A84B] transition min-h-[44px]"
                title="Randomise appearance and wardrobe"
              >
                Surprise me
              </button>
            )}
            <div className="hidden sm:block text-right">
              <div className="text-[10px] tracking-[0.3em] text-[#8899AA]">STAGE {stage + 1} OF {STAGES.length}</div>
              <div className="text-sm text-[#A0AEC0] mt-0.5 uppercase tracking-[0.2em]">{STAGES[stage].label}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto pb-32">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-6">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={STAGES[stage].key}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
            >
              {stage === 0 && (
                <AppearanceStage appearance={appearance} setAppearance={setAppearance} style={style} />
              )}
              {stage === 1 && (
                <BodyStage
                  appearance={appearance} style={style}
                  name={name} setName={setName}
                  pronouns={pronouns} setPronouns={setPronouns}
                  ageStart={ageStart} setAgeStart={setAgeStart}
                  heightCm={heightCm} setHeightCm={setHeightCm}
                  weightKg={weightKg} setWeightKg={setWeightKg}
                />
              )}
              {stage === 2 && (
                <StyleStage appearance={appearance} style={style} setStyle={setStyle} />
              )}
              {stage === 3 && (
                <AttributesStage
                  attributes={attributes}
                  setAttr={setAttr}
                  bumpAttr={bumpAttr}
                  remaining={remaining}
                  overall={overall}
                  grade={grade}
                  traderType={traderType}
                  applyPreset={applyPreset}
                  activePreset={activePreset}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Bottom nav */}
      <div className="fixed bottom-0 left-0 right-0 bg-gradient-to-t from-[#0A0E1A] via-[#0A0E1A] to-transparent pt-8 pb-4 px-4 sm:px-8">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center justify-center gap-2 mb-3">
            {STAGES.map((s, i) => (
              <button
                key={s.key}
                onClick={() => i < stage && setStage(i)}
                disabled={i > stage}
                className={`h-1.5 rounded-full transition-all ${
                  i === stage ? 'w-8 bg-[#C8A84B]' : i < stage ? 'w-3 bg-[#C8A84B]/50' : 'w-3 bg-[#2D3748]'
                }`}
                aria-label={`Stage ${i + 1}`}
              />
            ))}
          </div>
          <div className="flex gap-3">
            <button
              onClick={back}
              className="px-5 py-3 rounded-lg border border-[#2D3748] text-[#A0AEC0] hover:text-white hover:border-[#4a5568] transition"
            >
              {stage === 0 ? 'Exit' : 'Back'}
            </button>
            <button
              onClick={next}
              disabled={!canAdvance}
              className={`flex-1 py-3 rounded-lg font-semibold transition tracking-wide ${
                canAdvance
                  ? 'bg-[#C8A84B] text-[#0A0E1A] hover:bg-[#d4b860] shadow-lg shadow-[#C8A84B]/20'
                  : 'bg-[#1a1f2e] text-[#4a5568] cursor-not-allowed'
              }`}
            >
              {stage === STAGES.length - 1
                ? (remaining === 0 ? 'Begin Run →' : `${remaining} Points Left`)
                : 'Continue →'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ============================================================
// Stage: APPEARANCE  (extended physical features)
// ============================================================
function AppearanceStage({ appearance, setAppearance, style }) {
  const [tab, setTab] = useState('face')
  const tabs = [
    { key: 'face',    label: 'Face' },
    { key: 'skin',    label: 'Skin' },
    { key: 'jaw',     label: 'Jaw' },
    { key: 'hair',    label: 'Hair' },
    { key: 'colour',  label: 'Hair Colour' },
    { key: 'brow',    label: 'Eyebrows' },
    { key: 'eyes',    label: 'Eye Colour' },
    { key: 'eyeshape',label: 'Eye Shape' },
    { key: 'nose',    label: 'Nose' },
    { key: 'mouth',   label: 'Mouth' },
    { key: 'beard',   label: 'Facial Hair' },
    { key: 'glasses', label: 'Glasses' },
  ]
  const set = (k, v) => setAppearance(prev => ({ ...prev, [k]: v }))

  return (
    <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] gap-6">
      {/* Preview */}
      <div className="bg-[#0D1220] border border-[#2D3748] rounded-xl p-5">
        <SmallCaps>Live Preview</SmallCaps>
        <div className="mt-3 mx-auto w-full aspect-square max-w-[360px] rounded-lg overflow-hidden ring-1 ring-[#2D3748]">
          <CharacterAvatar appearance={appearance} style={style} size={400} className="w-full h-full" />
        </div>
        <div className="mt-3 text-center text-xs text-[#8899AA] tracking-wide">
          Boardroom portrait · COmodex original
        </div>
      </div>

      {/* Right tabs */}
      <div className="bg-[#0D1220] border border-[#2D3748] rounded-xl p-5">
        <div className="sm:hidden mb-3">
          <select
            value={tab}
            onChange={(e) => setTab(e.target.value)}
            className="w-full bg-[#0A0E1A] border border-[#2D3748] rounded-lg px-3 py-2 text-sm"
          >
            {tabs.map(t => <option key={t.key} value={t.key}>{t.label}</option>)}
          </select>
        </div>
        <div className="hidden sm:flex flex-wrap gap-1.5 mb-4">
          {tabs.map(t => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`px-3 py-1.5 rounded-md text-xs tracking-[0.18em] uppercase transition ${
                tab === t.key
                  ? 'bg-[#1a1610] text-[#C8A84B] border border-[#C8A84B]/60'
                  : 'bg-[#0A0E1A] text-[#A0AEC0] border border-[#2D3748] hover:border-[#4a5568]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'face' && (
          <SwatchGrid
            label="Face Shape"
            options={FACE_SHAPES.map(k => ({ key: k, label: FACE_LABELS[k] }))}
            value={appearance.faceShape}
            onChange={v => set('faceShape', v)}
            renderSwatch={(o, selected) => <FaceShapeSwatch shape={o.key} selected={selected} />}
          />
        )}

        {tab === 'skin' && (
          <SwatchGrid
            label="Skin Tone"
            options={SKIN_TONES.map(s => ({ key: s.key, label: s.key, colour: s.value }))}
            value={appearance.skinTone}
            onChange={v => set('skinTone', v)}
            renderSwatch={(o, selected) => <ColourSwatch colour={o.colour} selected={selected} />}
          />
        )}

        {tab === 'jaw' && (
          <SwatchGrid
            label="Jaw Line"
            options={JAW_LINES.map(k => ({ key: k, label: JAW_LABELS[k] }))}
            value={appearance.jaw}
            onChange={v => set('jaw', v)}
            renderSwatch={(o, selected) => <PillSwatch label={o.label} selected={selected} />}
          />
        )}

        {tab === 'hair' && (
          <SwatchGrid
            label="Hairstyle"
            options={HAIRSTYLES.map(k => ({ key: k, label: HAIRSTYLE_LABELS[k] }))}
            value={appearance.hairstyle}
            onChange={v => set('hairstyle', v)}
            renderSwatch={(o, selected) => (
              <MiniAvatarSwatch
                appearance={{ ...appearance, hairstyle: o.key }}
                style={style}
                selected={selected}
              />
            )}
          />
        )}

        {tab === 'colour' && (
          <SwatchGrid
            label="Hair Colour"
            options={HAIR_COLOURS.map(c => ({ key: c.key, label: c.key, colour: c.value }))}
            value={appearance.hairColour}
            onChange={v => set('hairColour', v)}
            renderSwatch={(o, selected) => <ColourSwatch colour={o.colour} selected={selected} />}
          />
        )}

        {tab === 'brow' && (
          <SwatchGrid
            label="Eyebrow Style"
            options={EYEBROW_STYLES.map(k => ({ key: k, label: EYEBROW_LABELS[k] }))}
            value={appearance.eyebrow}
            onChange={v => set('eyebrow', v)}
            renderSwatch={(o, selected) => <PillSwatch label={o.label} selected={selected} />}
          />
        )}

        {tab === 'eyes' && (
          <SwatchGrid
            label="Eye Colour"
            options={EYE_COLOURS.map(c => ({ key: c.key, label: c.key, colour: c.value }))}
            value={appearance.eyeColour}
            onChange={v => set('eyeColour', v)}
            renderSwatch={(o, selected) => <ColourSwatch colour={o.colour} selected={selected} />}
          />
        )}

        {tab === 'eyeshape' && (
          <SwatchGrid
            label="Eye Shape"
            options={EYE_SHAPES.map(k => ({ key: k, label: EYE_SHAPE_LABELS[k] }))}
            value={appearance.eyeShape}
            onChange={v => set('eyeShape', v)}
            renderSwatch={(o, selected) => <PillSwatch label={o.label} selected={selected} />}
          />
        )}

        {tab === 'nose' && (
          <SwatchGrid
            label="Nose Shape"
            options={NOSE_SHAPES.map(k => ({ key: k, label: NOSE_LABELS[k] }))}
            value={appearance.nose}
            onChange={v => set('nose', v)}
            renderSwatch={(o, selected) => <PillSwatch label={o.label} selected={selected} />}
          />
        )}

        {tab === 'mouth' && (
          <SwatchGrid
            label="Mouth Shape"
            options={MOUTH_SHAPES.map(k => ({ key: k, label: MOUTH_LABELS[k] }))}
            value={appearance.mouth}
            onChange={v => set('mouth', v)}
            renderSwatch={(o, selected) => <PillSwatch label={o.label} selected={selected} />}
          />
        )}

        {tab === 'beard' && (
          <SwatchGrid
            label="Facial Hair"
            options={FACIAL_HAIRS.map(k => ({ key: k, label: FACIAL_HAIR_LABELS[k] }))}
            value={appearance.facialHair}
            onChange={v => set('facialHair', v)}
            renderSwatch={(o, selected) => <PillSwatch label={o.label.split(' ')[0]} selected={selected} />}
          />
        )}

        {tab === 'glasses' && (
          <SwatchGrid
            label="Glasses"
            options={GLASSES_OPTIONS.map(k => ({ key: k, label: GLASSES_LABELS[k] }))}
            value={appearance.glasses}
            onChange={v => set('glasses', v)}
            renderSwatch={(o, selected) => <PillSwatch label={o.label.split(' ')[0]} selected={selected} />}
          />
        )}
      </div>
    </div>
  )
}

// ============================================================
// Stage: BODY  (height, weight, identity + live silhouette)
// ============================================================
function BodyStage({
  appearance, style,
  name, setName,
  pronouns, setPronouns,
  ageStart, setAgeStart,
  heightCm, setHeightCm,
  weightKg, setWeightKg,
}) {
  // Compose head over body silhouette in the preview.
  return (
    <div className="grid grid-cols-1 md:grid-cols-[minmax(0,360px)_minmax(0,1fr)] gap-6">
      {/* Live full-body preview */}
      <div className="bg-[#0D1220] border border-[#2D3748] rounded-xl p-5">
        <SmallCaps>Full-Body Preview</SmallCaps>
        <div className="mt-3 mx-auto flex flex-col items-center">
          {/* Stack: head portrait sits on top of body silhouette */}
          <div className="relative" style={{ width: 220 }}>
            <div className="flex justify-center">
              <CharacterAvatar appearance={appearance} style={style} size={140} />
            </div>
            <div className="-mt-6 flex justify-center">
              <BodySilhouette
                heightCm={heightCm}
                weightKg={weightKg}
                skinTone={appearance.skinTone}
                width={220}
              />
            </div>
          </div>
          <div className="mt-3 text-center text-xs text-[#8899AA] tracking-wide">
            {heightCm} cm · {weightKg} kg
          </div>
        </div>
      </div>

      {/* Right column: identity + sliders */}
      <div className="space-y-4">
        <div className="bg-[#0D1220] border border-[#2D3748] rounded-xl p-5">
          <SmallCaps>Name</SmallCaps>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={32}
            placeholder="Alex Morgan"
            className="mt-2 w-full bg-transparent border-b border-[#2D3748] focus:border-[#C8A84B] outline-none text-3xl py-2"
            style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="bg-[#0D1220] border border-[#2D3748] rounded-xl p-5">
            <SmallCaps>Pronouns</SmallCaps>
            <div className="mt-3 flex flex-wrap gap-2">
              {PRONOUNS.map(p => (
                <Pill key={p} active={pronouns === p} onClick={() => setPronouns(p)}>{p}</Pill>
              ))}
            </div>
          </div>
          <div className="bg-[#0D1220] border border-[#2D3748] rounded-xl p-5">
            <SmallCaps>Starting Age</SmallCaps>
            <div className="mt-3 flex flex-wrap gap-2">
              {AGES.map(a => (
                <Pill key={a} active={ageStart === a} onClick={() => setAgeStart(a)}>{a}</Pill>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-[#0D1220] border border-[#2D3748] rounded-xl p-5">
          <BodySlider
            label="Height"
            unit="cm"
            min={HEIGHT_MIN}
            max={HEIGHT_MAX}
            value={heightCm}
            onChange={setHeightCm}
          />
          <div className="h-4" />
          <BodySlider
            label="Weight"
            unit="kg"
            min={WEIGHT_MIN}
            max={WEIGHT_MAX}
            value={weightKg}
            onChange={setWeightKg}
          />
        </div>
      </div>
    </div>
  )
}

function BodySlider({ label, unit, min, max, value, onChange }) {
  return (
    <div>
      <div className="flex items-baseline justify-between mb-1.5">
        <div className="text-sm font-semibold tracking-wide">{label}</div>
        <div
          className="text-xl tabular-nums"
          style={{ fontFamily: "'JetBrains Mono', monospace", color: '#C8A84B' }}
        >
          {value} <span className="text-[10px] text-[#8899AA] tracking-[0.2em]">{unit.toUpperCase()}</span>
        </div>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(parseInt(e.target.value, 10))}
        className="w-full accent-[#C8A84B]"
        aria-label={label}
      />
      <div className="flex justify-between text-[10px] text-[#8899AA] mt-1 tracking-wider">
        <span>{min} {unit}</span>
        <span>{max} {unit}</span>
      </div>
    </div>
  )
}

// ============================================================
// Stage: STYLE
// ============================================================
function StyleStage({ appearance, style, setStyle }) {
  const set = (k, v) => setStyle(prev => ({ ...prev, [k]: v }))
  const garmentDef = GARMENTS.find(g => g.key === style.garment) || GARMENTS[0]
  // Shirt colour doubles as the scarf on the overcoat; label accordingly.
  const shirtLabel = style.garment === 'overcoat' ? 'Scarf'
    : garmentDef.collar ? 'Shirt Underneath'
    : style.garment === 'shirt' ? 'Shirt Colour'
    : null

  return (
    <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] gap-6">
      <div className="bg-[#0D1220] border border-[#2D3748] rounded-xl p-5">
        <SmallCaps>Live Preview</SmallCaps>
        <div className="mt-3 mx-auto w-full aspect-square max-w-[360px] rounded-lg overflow-hidden ring-1 ring-[#2D3748]">
          <CharacterAvatar appearance={appearance} style={style} size={400} className="w-full h-full" />
        </div>
        <div className="mt-4">
          <SmallCaps>Looks</SmallCaps>
          <div className="mt-2 grid grid-cols-2 gap-1.5">
            {WARDROBE_PRESETS.map(p => (
              <button
                key={p.key}
                onClick={() => setStyle(prev => ({ ...prev, ...p.style }))}
                className="px-3 py-2 rounded-md text-xs tracking-[0.14em] uppercase border border-[#2D3748] text-[#A0AEC0] hover:border-[#C8A84B]/60 hover:text-[#C8A84B] transition min-h-[44px]"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-[#0D1220] border border-[#2D3748] rounded-xl p-5 space-y-6">
        <SwatchGrid
          label="Garment"
          options={GARMENTS.map(g => ({ key: g.key, label: g.label }))}
          value={style.garment}
          onChange={v => {
            const def = GARMENTS.find(g => g.key === v)
            setStyle(prev => ({
              ...prev,
              garment: v,
              pattern: def?.pattern ? prev.pattern : 'solid',
              tie: def?.tie ? prev.tie : 'none',
            }))
          }}
          renderSwatch={(o, selected) => (
            <MiniAvatarSwatch
              appearance={appearance}
              style={{ ...style, garment: o.key }}
              selected={selected}
              crop="torso"
            />
          )}
        />
        <SwatchGrid
          label="Garment Colour"
          options={GARMENT_COLOURS.map(c => ({ key: c.key, label: c.key, colour: c.value }))}
          value={style.garmentColour}
          onChange={v => set('garmentColour', v)}
          renderSwatch={(o, selected) => <ColourSwatch colour={o.colour} selected={selected} />}
        />
        {garmentDef.pattern && (
          <SwatchGrid
            label="Fabric"
            options={PATTERNS.map(k => ({ key: k, label: PATTERN_LABELS[k] }))}
            value={style.pattern}
            onChange={v => set('pattern', v)}
            renderSwatch={(o, selected) => <PillSwatch label={o.label} selected={selected} />}
          />
        )}
        {shirtLabel && (
          <SwatchGrid
            label={shirtLabel}
            options={SHIRT_COLOURS.map(c => ({ key: c.key, label: c.key, colour: c.value }))}
            value={style.shirtColour}
            onChange={v => set('shirtColour', v)}
            renderSwatch={(o, selected) => <ColourSwatch colour={o.colour} selected={selected} />}
          />
        )}
        {garmentDef.tie && (
          <SwatchGrid
            label="Tie / Accessory"
            options={TIE_OPTIONS.map(t => ({ key: t.key, label: t.label, colour: t.value }))}
            value={style.tie}
            onChange={v => set('tie', v)}
            renderSwatch={(o, selected) =>
              o.colour
                ? <ColourSwatch colour={o.colour} selected={selected} />
                : <PillSwatch label="—" selected={selected} />
            }
          />
        )}
        <SwatchGrid
          label="Watch"
          options={WATCH_OPTIONS.map(k => ({ key: k, label: WATCH_LABELS[k] }))}
          value={style.watch}
          onChange={v => set('watch', v)}
          renderSwatch={(o, selected) => <PillSwatch label={o.label.split(' ')[0]} selected={selected} />}
        />
      </div>
    </div>
  )
}

// ============================================================
// Stage: ATTRIBUTES
// ============================================================
function AttributesStage({
  attributes, setAttr, bumpAttr, remaining, overall, grade, traderType, applyPreset, activePreset,
}) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-6">
      <div className="space-y-3">
        <div className="bg-[#0D1220] border border-[#2D3748] rounded-xl p-4">
          <SmallCaps>Quick Presets</SmallCaps>
          <div className="mt-3 grid grid-cols-3 sm:grid-cols-6 gap-2">
            {PRESET_BUTTONS.map(p => (
              <button
                key={p.key}
                onClick={() => applyPreset(p.key)}
                className={`px-2 py-2 rounded-md text-[11px] tracking-[0.12em] uppercase border transition ${
                  activePreset === p.key
                    ? 'border-[#C8A84B] bg-[#1a1610] text-[#C8A84B]'
                    : 'border-[#2D3748] bg-[#0A0E1A] text-[#A0AEC0] hover:border-[#4a5568]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-[#0D1220] border border-[#2D3748] rounded-xl p-4 sm:p-5 space-y-4">
          {ATTR_KEYS.map(k => (
            <AttrSlider
              key={k}
              attrKey={k}
              meta={ATTR_META[k]}
              value={attributes[k]}
              onChange={v => setAttr(k, v)}
              onBump={d => bumpAttr(k, d)}
              remaining={remaining}
            />
          ))}
        </div>
      </div>

      <div className="space-y-3">
        <div className="bg-[#0D1220] border border-[#2D3748] rounded-xl p-5 text-center">
          <SmallCaps>Overall Rating</SmallCaps>
          <motion.div
            key={grade.label}
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 240, damping: 18 }}
            className="mt-2 leading-none"
          >
            <div
              className="text-7xl font-bold"
              style={{ color: grade.colour, fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              {grade.label}
            </div>
            <div
              className="mt-2 text-sm tracking-[0.25em] text-[#A0AEC0]"
              style={{ fontFamily: "'JetBrains Mono', monospace" }}
            >
              {overall} OVR
            </div>
          </motion.div>
        </div>

        <div className="bg-[#0D1220] border border-[#2D3748] rounded-xl p-5">
          <SmallCaps>Trader Type</SmallCaps>
          <div
            className="mt-2 text-2xl"
            style={{ fontFamily: "'Playfair Display', Georgia, serif", color: '#F7FAFC' }}
          >
            {traderType}
          </div>
          <div className="mt-1 text-xs text-[#8899AA]">Detected from your stat profile.</div>
        </div>

        <div
          className={`bg-[#0D1220] border rounded-xl p-5 transition-colors ${
            remaining === 0 ? 'border-[#C8A84B]/60' : remaining < 0 ? 'border-[#A04848]' : 'border-[#2D3748]'
          }`}
        >
          <SmallCaps>Points Pool</SmallCaps>
          <div
            className="mt-2 text-3xl"
            style={{
              fontFamily: "'JetBrains Mono', monospace",
              color: remaining === 0 ? '#C8A84B' : remaining < 0 ? '#E07070' : '#F7FAFC',
            }}
          >
            {remaining}
          </div>
          <div className="mt-1 text-xs text-[#8899AA]">
            {remaining === 0 ? 'Allocated.' : remaining > 0 ? 'Points remaining.' : 'Over budget.'}
          </div>
        </div>
      </div>
    </div>
  )
}

function AttrSlider({ attrKey, meta, value, onChange, onBump, remaining }) {
  const fillColour = statBarColour(value)
  return (
    <div>
      <div className="flex items-baseline justify-between mb-1.5">
        <div>
          <div className="text-sm font-semibold tracking-wide">{meta.label}</div>
          <div className="text-[11px] text-[#8899AA]">{meta.sub}</div>
        </div>
        <div
          className="text-xl tabular-nums"
          style={{ fontFamily: "'JetBrains Mono', monospace", color: fillColour }}
        >
          {value}
        </div>
      </div>
      <div className="flex items-center gap-2">
        <button
          onClick={() => onBump(-1)}
          className="w-8 h-8 rounded-md border border-[#2D3748] bg-[#0A0E1A] text-[#A0AEC0] hover:border-[#C8A84B] hover:text-[#C8A84B] transition flex items-center justify-center"
          aria-label={`Decrease ${meta.label}`}
        >
          −
        </button>
        <div className="relative flex-1 h-3 rounded-full bg-[#0A0E1A] border border-[#2D3748] overflow-hidden">
          <div
            className="absolute inset-y-0 left-0 transition-[width] duration-150"
            style={{
              width: `${((value - ATTR_MIN) / (ATTR_MAX - ATTR_MIN)) * 100}%`,
              background: `linear-gradient(90deg, #A04848, #C08C50, #C7B45A, #5DA85B, #C8A84B)`,
              backgroundSize: `${100 / ((value - ATTR_MIN) / (ATTR_MAX - ATTR_MIN) || 0.0001)}% 100%`,
            }}
          />
          <input
            type="range"
            min={ATTR_MIN}
            max={ATTR_MAX}
            value={value}
            onChange={(e) => onChange(parseInt(e.target.value, 10))}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            aria-label={meta.label}
          />
        </div>
        <button
          onClick={() => onBump(+1)}
          disabled={remaining <= 0 && value < ATTR_MAX}
          className="w-8 h-8 rounded-md border border-[#2D3748] bg-[#0A0E1A] text-[#A0AEC0] hover:border-[#C8A84B] hover:text-[#C8A84B] transition flex items-center justify-center disabled:opacity-40 disabled:cursor-not-allowed"
          aria-label={`Increase ${meta.label}`}
        >
          +
        </button>
      </div>
    </div>
  )
}

// ============================================================
// Reusable bits
// ============================================================
function SmallCaps({ children }) {
  return (
    <div className="text-[10px] tracking-[0.3em] uppercase text-[#8899AA]">{children}</div>
  )
}

function Pill({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={`px-4 py-2 rounded-full border text-sm transition ${
        active
          ? 'border-[#C8A84B] bg-[#1a1610] text-[#C8A84B]'
          : 'border-[#2D3748] bg-[#0A0E1A] text-[#A0AEC0] hover:border-[#4a5568]'
      }`}
    >
      {children}
    </button>
  )
}

function SwatchGrid({ label, options, value, onChange, renderSwatch }) {
  return (
    <div>
      <SmallCaps>{label}</SmallCaps>
      <div className="mt-3 flex gap-2 overflow-x-auto pb-2 -mx-1 px-1">
        {options.map(o => (
          <button
            key={o.key}
            onClick={() => onChange(o.key)}
            title={o.label}
            className="flex-shrink-0 flex flex-col items-center gap-1.5 group"
          >
            {renderSwatch(o, value === o.key)}
            <span className={`text-[10px] tracking-wide ${value === o.key ? 'text-[#C8A84B]' : 'text-[#8899AA] group-hover:text-[#A0AEC0]'}`}>
              {o.label}
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}

function ColourSwatch({ colour, selected }) {
  return (
    <span
      className={`w-12 h-12 rounded-full border-2 transition flex items-center justify-center ${
        selected ? 'border-[#C8A84B] scale-110' : 'border-[#2D3748]'
      }`}
      style={{ background: colour || '#0A0E1A' }}
    >
      {!colour && <span className="text-[10px] text-[#8899AA]">—</span>}
    </span>
  )
}

function PillSwatch({ label, selected }) {
  return (
    <span
      className={`px-3 h-12 min-w-[64px] rounded-md border-2 flex items-center justify-center text-xs ${
        selected
          ? 'border-[#C8A84B] bg-[#1a1610] text-[#C8A84B]'
          : 'border-[#2D3748] bg-[#0A0E1A] text-[#A0AEC0]'
      }`}
    >
      {label}
    </span>
  )
}

function FaceShapeSwatch({ shape, selected }) {
  const stroke = selected ? '#C8A84B' : '#5A6A74'
  return (
    <span
      className={`w-12 h-12 rounded-md border-2 flex items-center justify-center ${
        selected ? 'border-[#C8A84B] bg-[#1a1610]' : 'border-[#2D3748] bg-[#0A0E1A]'
      }`}
    >
      <svg viewBox="0 0 40 40" width="34" height="34">
        {shape === 'oval' && <ellipse cx="20" cy="22" rx="11" ry="14" fill="none" stroke={stroke} strokeWidth="2" />}
        {shape === 'round' && <circle cx="20" cy="22" r="13" fill="none" stroke={stroke} strokeWidth="2" />}
        {shape === 'angular' && (
          <path d="M 20 8 L 31 14 L 32 26 L 26 34 L 14 34 L 8 26 L 9 14 Z" fill="none" stroke={stroke} strokeWidth="2" />
        )}
      </svg>
    </span>
  )
}

function MiniAvatarSwatch({ appearance, style, selected, crop = 'head' }) {
  // Renders the real avatar so every option previews itself accurately —
  // no hand-drawn mini icons to keep in sync with the render engine.
  const shift = crop === 'torso' ? '-46px' : '0px'
  return (
    <span
      className={`w-12 h-12 rounded-md border-2 overflow-hidden block ${
        selected ? 'border-[#C8A84B]' : 'border-[#2D3748]'
      }`}
      style={{ position: 'relative' }}
    >
      <span style={{ position: 'absolute', top: shift, left: '-24px' }}>
        <CharacterAvatar appearance={appearance} style={style} size={96} />
      </span>
    </span>
  )
}
