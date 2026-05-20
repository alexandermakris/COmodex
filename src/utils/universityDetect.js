// universityDetect.js — Meta F4: University-first onboarding
// Detect a uni from the user's signup email + return the matching
// "join your society" suggestion.

const UNIS = [
  { id: 'exeter',    domain: 'exeter.ac.uk',   name: 'Exeter Commodity Trading',   short: 'Exeter CTS', invite: 'EXETERCTS' },
  { id: 'imperial',  domain: 'imperial.ac.uk', name: 'Imperial Quant Fund',        short: 'Imperial',   invite: 'IMPQF' },
  { id: 'lse',       domain: 'lse.ac.uk',      name: 'LSE Investments Society',    short: 'LSE',        invite: 'LSEINV' },
  { id: 'cambridge', domain: 'cam.ac.uk',      name: 'Cambridge Finance Society',  short: 'Cambridge',  invite: 'CAMFIN' },
  { id: 'oxford',    domain: 'ox.ac.uk',       name: 'Oxford Investment Society',  short: 'Oxford',     invite: 'OXFINV' },
  { id: 'warwick',   domain: 'warwick.ac.uk',  name: 'Warwick Trading Society',    short: 'Warwick',    invite: 'WARTRADE' },
  { id: 'bristol',   domain: 'bristol.ac.uk',  name: 'Bristol Finance Society',    short: 'Bristol',    invite: 'BRISFIN' },
  { id: 'durham',    domain: 'dur.ac.uk',      name: 'Durham Markets Society',     short: 'Durham',     invite: 'DURMKT' },
]

export function detectUniversity(email) {
  if (!email) return null
  const lower = email.toLowerCase().trim()
  return UNIS.find(u => lower.endsWith('@' + u.domain) || lower.endsWith('.' + u.domain)) || null
}

export function allUniversities() { return UNIS }
