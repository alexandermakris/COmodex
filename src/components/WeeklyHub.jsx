import React, { lazy } from 'react'
import CareerTabHub from './shared/CareerTabHub.jsx'
import { useStore } from '../state/store.jsx'
import { getUnlockedFeatures } from '../engine/unlocks.js'

const WeeklyReportsArchive = lazy(() => import('./WeeklyReportsArchive.jsx'))
const WeeklyFocus = lazy(() => import('./WeeklyFocus.jsx'))
const MDWeeklyConversation = lazy(() => import('./MDWeeklyConversation.jsx'))
const MentorLetter = lazy(() => import('./MentorLetter.jsx'))
const ClassroomMode = lazy(() => import('./ClassroomMode.jsx'))

// Your recurring check-ins: the Monday report, this week's focus, the MD's
// weekly review, mentor letters, and classroom lessons — one destination.
const TABS = [
  { key: 'reports',   label: 'Reports',   icon: '📊', node: <WeeklyReportsArchive /> },
  { key: 'focus',     label: 'Focus',     icon: '🎯', node: <WeeklyFocus /> },
  { key: 'md',        label: 'MD Review', icon: '👔', node: <MDWeeklyConversation /> },
  { key: 'mentor',    label: 'Mentor',    icon: '✉️', node: <MentorLetter /> },
  { key: 'classroom', label: 'Classroom', icon: '🏫', node: <ClassroomMode /> },
]

export default function WeeklyHub({ route }) {
  const { state } = useStore()
  const unlocked = getUnlockedFeatures(state)
  const tabs = TABS.filter(t => unlocked.has(t.key))
  const initialKey = route && route !== 'weekly' ? route : undefined
  return <CareerTabHub tabs={tabs} initialKey={initialKey} />
}
