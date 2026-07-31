// Dev-only preview harness — renders any registered component in isolation
// via ?preview=<key>, without auth or click-path setup. Never ships: the
// only import site is behind a static import.meta.env.DEV check in App.jsx,
// so production builds tree-shake the whole module away.
//
// Usage:  http://localhost:5173/?preview            → index of keys
//         http://localhost:5173/?preview=avatar-gallery
//         http://localhost:5173/?preview=stats

import React, { Suspense, lazy, useMemo, useState } from 'react'
import { StoreProvider, newCareer } from '../state/store.jsx'
import CharacterAvatar, {
  SKIN_TONES, HAIR_COLOURS, EYE_COLOURS, FACE_SHAPES, HAIRSTYLES,
  FACIAL_HAIRS, GLASSES_OPTIONS, EYEBROW_STYLES, NOSE_SHAPES,
  MOUTH_SHAPES, JAW_LINES, EYE_SHAPES, GARMENTS, GARMENT_COLOURS,
  PATTERNS, SHIRT_COLOURS, TIE_OPTIONS, WATCH_OPTIONS,
} from '../components/shared/CharacterAvatar.jsx'

const AuthScreen = lazy(() => import('../components/auth/AuthScreen.jsx'))
const MainMenu = lazy(() => import('../components/MainMenu.jsx'))
const CharacterCreation = lazy(() => import('../components/CharacterCreation.jsx'))
const PlayerProfileSetup = lazy(() => import('../components/PlayerProfileSetup.jsx'))
const CareerHub = lazy(() => import('../components/CareerHub.jsx'))
const RunSetup = lazy(() => import('../components/RunSetup.jsx'))
const StatsPage = lazy(() => import('../components/StatsPage.jsx'))
const MarketsPage = lazy(() => import('../components/MarketsPage.jsx'))
const Journal = lazy(() => import('../components/Journal.jsx'))
const CommodTimes = lazy(() => import('../components/CommodTimes.jsx'))
const PromotionCeremony = lazy(() => import('../components/PromotionCeremony.jsx'))
const BankruptcyScreen = lazy(() => import('../components/BankruptcyScreen.jsx'))
const RetirementScreen = lazy(() => import('../components/RetirementScreen.jsx'))
const HistoricalScenarioScreen = lazy(() => import('../components/HistoricalScenarioScreen.jsx'))
const MDWeeklyConversation = lazy(() => import('../components/MDWeeklyConversation.jsx'))
const PsychologyPanel = lazy(() => import('../components/PsychologyPanel.jsx'))
const GlossaryPanel = lazy(() => import('../components/GlossaryPanel.jsx'))
const ObjectivesPage = lazy(() => import('../components/ObjectivesPage.jsx'))
const AchievementPanel = lazy(() => import('../components/AchievementPanel.jsx'))
const LoadingScreen = lazy(() => import('../components/LoadingScreen.jsx'))

const noop = () => {}

function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)]
}

// Deterministic PRNG so the gallery is stable across reloads (tweakable via &seed=)
function mulberry(seed) {
  let a = seed >>> 0
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function randomAppearance(rng) {
  return {
    faceShape: pick(rng, FACE_SHAPES),
    skinTone: pick(rng, SKIN_TONES).key,
    hairstyle: pick(rng, HAIRSTYLES),
    hairColour: pick(rng, HAIR_COLOURS).key,
    eyeColour: pick(rng, EYE_COLOURS).key,
    facialHair: pick(rng, FACIAL_HAIRS),
    glasses: pick(rng, GLASSES_OPTIONS),
    eyebrow: pick(rng, EYEBROW_STYLES),
    nose: pick(rng, NOSE_SHAPES),
    mouth: pick(rng, MOUTH_SHAPES),
    jaw: pick(rng, JAW_LINES),
    eyeShape: pick(rng, EYE_SHAPES),
  }
}

export function randomStyle(rng) {
  return {
    garment: pick(rng, GARMENTS).key,
    garmentColour: pick(rng, GARMENT_COLOURS).key,
    pattern: pick(rng, PATTERNS),
    shirtColour: pick(rng, SHIRT_COLOURS).key,
    tie: pick(rng, TIE_OPTIONS).key,
    watch: pick(rng, WATCH_OPTIONS),
  }
}

// Grid of randomized avatars — the workbench for wardrobe / render work.
function AvatarGallery() {
  const params = new URLSearchParams(window.location.search)
  const seed = Number(params.get('seed')) || 42
  const [size, setSize] = useState(112)
  const people = useMemo(() => {
    const rng = mulberry(seed)
    return Array.from({ length: 24 }, (_, i) => ({
      id: i,
      appearance: randomAppearance(rng),
      style: randomStyle(rng),
    }))
  }, [seed])

  return (
    <div className="min-h-screen bg-[#0A0E1A] p-8">
      <div className="flex items-baseline gap-4 mb-6">
        <h1 className="text-[#C8A84B] text-xl" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
          Avatar gallery
        </h1>
        <span className="text-[#5A6878] font-mono text-xs">seed={seed} · &seed=N to reroll</span>
        <label className="ml-auto text-[#8899AA] font-mono text-xs flex items-center gap-2">
          size
          <input type="range" min="48" max="240" value={size} onChange={e => setSize(Number(e.target.value))} />
          {size}px
        </label>
      </div>
      <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${size + 24}px, 1fr))` }}>
        {people.map(p => (
          <div key={p.id} className="rounded-xl border border-[#1C2333] bg-[#0D1220] p-3 flex flex-col items-center gap-2">
            <CharacterAvatar appearance={p.appearance} style={p.style} size={size} />
            <div className="text-[9px] font-mono text-[#5A6878] text-center leading-tight">
              {p.appearance.hairstyle} · {p.style.garment} · {p.style.garmentColour}
              {p.style.pattern !== 'solid' ? ` · ${p.style.pattern}` : ''}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// A mid-game career state so data-hungry screens have something to show.
function previewCareer() {
  const c = newCareer({ name: 'Preview Trader', identity: 'disciplined', slot: 9, seedId: 'baseline' })
  return c
}

function InStore({ children }) {
  const initial = useMemo(previewCareer, [])
  return <StoreProvider initial={initial}>{children}</StoreProvider>
}

const mockProfile = {
  name: 'Preview Trader',
  traderType: 'Macro',
  overallRating: 74,
  appearance: null,
  style: null,
}

// key → { label, render }
const REGISTRY = {
  'avatar-gallery': { label: 'Avatar gallery (wardrobe workbench)', render: () => <AvatarGallery /> },
  'character-creation': { label: 'Character builder', render: () => <CharacterCreation onComplete={noop} onCancel={noop} /> },
  'profile-setup': { label: 'Player profile setup', render: () => <PlayerProfileSetup onComplete={noop} /> },
  'auth': { label: 'Auth screen', render: () => <AuthScreen /> },
  'menu': {
    label: 'Main menu',
    render: () => (
      <MainMenu profile={mockProfile} onEditProfile={noop} onCareerHub={noop} onLeagues={noop} onCompetitions={noop}
        onGuidedTour={noop}
        onDaily={noop} onProfile={noop} onMail={noop} onWrapped={noop} onRecap={noop} onSociety={noop} onHallOfFame={noop} />
    ),
  },
  'career-hub': { label: 'Career hub', render: () => <CareerHub profile={mockProfile} onBack={noop} onNewCareer={noop} onCustomCareer={noop} onLoadSlot={noop} /> },
  'run-setup': { label: 'Run setup (archetypes/modifiers)', render: () => <RunSetup onBegin={noop} onBack={noop} /> },
  'stats': { label: 'Stats page', render: () => <InStore><StatsPage /></InStore> },
  'markets': { label: 'Markets page', render: () => <InStore><MarketsPage /></InStore> },
  'journal': { label: 'Journal', render: () => <InStore><Journal /></InStore> },
  'times': { label: 'CommodTimes', render: () => <InStore><CommodTimes onClose={noop} /></InStore> },
  'promotion': {
    label: 'Promotion ceremony',
    render: () => (
      <InStore>
        <PromotionCeremony promotion={{ id: 'trader', label: 'Trader', cityId: 'SINGAPORE', queuedDay: 120 }} onComplete={noop} />
      </InStore>
    ),
  },
  'bankruptcy': { label: 'Bankruptcy screen', render: () => <InStore><BankruptcyScreen onContinue={noop} onRestart={noop} /></InStore> },
  'retirement': { label: 'Retirement screen', render: () => <InStore><RetirementScreen /></InStore> },
  'historical': { label: 'Historical scenarios', render: () => <InStore><HistoricalScenarioScreen /></InStore> },
  'md': { label: 'MD weekly conversation', render: () => <InStore><MDWeeklyConversation /></InStore> },
  'psychology': { label: 'Psychology panel', render: () => <InStore><PsychologyPanel /></InStore> },
  'glossary': { label: 'Glossary', render: () => <InStore><GlossaryPanel /></InStore> },
  'objectives': { label: 'Objectives', render: () => <InStore><ObjectivesPage /></InStore> },
  'achievements': { label: 'Achievements', render: () => <InStore><AchievementPanel /></InStore> },
  'loading': { label: 'Loading screen', render: () => <LoadingScreen /> },
}

function Index() {
  return (
    <div className="min-h-screen bg-[#0A0E1A] p-10">
      <h1 className="text-[#C8A84B] text-2xl mb-1" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
        Preview harness
      </h1>
      <p className="text-[#8899AA] font-mono text-xs mb-8">dev-only · ?preview=&lt;key&gt;</p>
      <div className="grid gap-2 max-w-lg">
        {Object.entries(REGISTRY).map(([key, { label }]) => (
          <a key={key} href={`?preview=${key}`}
            className="px-4 py-3 rounded-lg border border-[#1C2333] bg-[#0D1220] text-[#CBD5E0] hover:border-[#C8A84B]/40 transition-colors flex justify-between">
            <span>{label}</span>
            <span className="font-mono text-xs text-[#5A6878]">{key}</span>
          </a>
        ))}
      </div>
    </div>
  )
}

export default function PreviewHarness() {
  const key = new URLSearchParams(window.location.search).get('preview')
  const entry = REGISTRY[key]
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0A0E1A]" />}>
      {entry ? entry.render() : <Index />}
    </Suspense>
  )
}
