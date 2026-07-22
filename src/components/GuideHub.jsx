import React, { lazy } from 'react'
import CareerTabHub from './shared/CareerTabHub.jsx'

const CareerGuide = lazy(() => import('./CareerGuide.jsx'))
const GlossaryPanel = lazy(() => import('./GlossaryPanel.jsx'))

// Reference desk: the career guide and the glossary of terms, paired.
const TABS = [
  { key: 'guide',    label: 'Career Guide', icon: '🏢', node: <CareerGuide /> },
  { key: 'glossary', label: 'Glossary',     icon: '📖', node: <GlossaryPanel /> },
]

export default function GuideHub({ route }) {
  const initialKey = route && route !== 'guide' ? route : undefined
  return <CareerTabHub tabs={TABS} initialKey={initialKey} />
}
