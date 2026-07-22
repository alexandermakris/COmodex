import React, { lazy } from 'react'
import CareerTabHub from './shared/CareerTabHub.jsx'

const WorldMap = lazy(() => import('./WorldMap.jsx'))
const CityMap = lazy(() => import('./CityMap.jsx'))

// The trade world: the global flow map and your current city, paired.
const TABS = [
  { key: 'map',  label: 'World Map', icon: '🌍', node: <WorldMap /> },
  { key: 'city', label: 'City',      icon: '🏙', node: <CityMap /> },
]

export default function WorldHub({ route }) {
  const initialKey = route && route !== 'map' ? route : undefined
  return <CareerTabHub tabs={TABS} initialKey={initialKey} />
}
