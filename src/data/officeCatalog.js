// Office catalog — the cities you can open desks in.
// Each office has a specialization that grants a revenue bonus to matching
// traders, an unlock cost, and a base slot count. Original copy.

export const OFFICE_CATALOG = [
  {
    key: 'london',
    label: 'London',
    desk: 'London Desk',
    specialization: 'crude',
    unlockCost: 0,           // starting office, free
    slots: 3,
    description: 'The home desk. Crude, distillates, the European energy book.',
    timezone: 'GMT',
    emoji: '🇬🇧',
  },
  {
    key: 'newyork',
    label: 'New York',
    desk: 'NYC Desk',
    specialization: 'natgas',
    unlockCost: 250_000,
    slots: 4,
    description: 'Henry Hub gas, North American power, dollar-denominated everything.',
    timezone: 'EST',
    emoji: '🇺🇸',
  },
  {
    key: 'geneva',
    label: 'Geneva',
    desk: 'Geneva Desk',
    specialization: 'gold',
    unlockCost: 1_000_000,
    slots: 4,
    description: 'Precious metals. Vaults, refineries, discreet wealth.',
    timezone: 'CET',
    emoji: '🇨🇭',
  },
  {
    key: 'houston',
    label: 'Houston',
    desk: 'Houston Desk',
    specialization: 'crude',
    unlockCost: 3_000_000,
    slots: 5,
    description: 'WTI, refining margins, the American oil patch up close.',
    timezone: 'CST',
    emoji: '🛢️',
  },
  {
    key: 'singapore',
    label: 'Singapore',
    desk: 'Singapore Desk',
    specialization: 'copper',
    unlockCost: 8_000_000,
    slots: 5,
    description: 'Asian metals, LME copper flow, China demand in real time.',
    timezone: 'SGT',
    emoji: '🇸🇬',
  },
  {
    key: 'dubai',
    label: 'Dubai',
    desk: 'Dubai Desk',
    specialization: 'wheat',
    unlockCost: 20_000_000,
    slots: 6,
    description: 'Grains, sovereigns, and the crossroads of physical flow.',
    timezone: 'GST',
    emoji: '🇦🇪',
  },
]

export const SPECIALIZATION_BONUS = 0.30  // +30% revenue when trader spec matches office spec

export function officeByKey(key) {
  return OFFICE_CATALOG.find(o => o.key === key) || null
}

// Find the next office the player can/should unlock — the cheapest one not yet open.
export function nextLockedOffice(unlockedKeys) {
  for (const o of OFFICE_CATALOG) {
    if (!unlockedKeys.includes(o.key)) return o
  }
  return null
}
