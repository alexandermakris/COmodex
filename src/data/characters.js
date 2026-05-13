// Named recurring characters per city. Each city has 5 characters beyond the MD:
// colleague, desk_rival, mentor, client, admin. They have relationship scores,
// memory flags, and are referenced by the brief, situation cards, and events.
//
// relationship: starts at 0, shifts via card outcomes and visits.
// memory: array of {day, text} entries — recent things they remember about you.

export const CHARACTERS = {
  LONDON: [
    { id: 'tom_chen', name: 'Tom Chen', role: 'colleague', title: 'Desk Analyst',
      personality: 'Quiet, methodical, reads every report. Remembers when you help him.',
      greeting: 'Morning. Anything in the overnight?',
      flavour: 'Tom is already at his desk when you arrive. He always is.' },
    { id: 'fiona_blake', name: 'Fiona Blake', role: 'desk_rival', title: 'Junior Trader',
      personality: 'Competitive, sharp, slightly confrontational. Respects strength.',
      greeting: 'Saw your position yesterday. Interesting.',
      flavour: 'Fiona glances at your screen as she passes. She does that.' },
    { id: 'james_oconnor', name: 'James O\'Connor', role: 'mentor', title: 'Senior Trader',
      personality: 'Experienced, laconic, gives advice only when earned.',
      greeting: 'Still here? Good.',
      flavour: 'O\'Connor has been on the desk for nineteen years. He has seen everything once.' },
    { id: 'sarah_abbott', name: 'Sarah Abbott', role: 'client', title: 'Portfolio Manager, Albion Fund',
      personality: 'Professional, demands good calls, remembers bad ones.',
      greeting: 'I have five minutes. What\'s your view?',
      flavour: 'Abbott manages £400m. She does not call to chat.' },
    { id: 'deirdre_walsh', name: 'Deirdre Walsh', role: 'admin', title: 'Desk Operations',
      personality: 'Friendly, knows everything about the office, quietly powerful.',
      greeting: 'Need anything sorted?',
      flavour: 'Deirdre has been in ops longer than most traders have been alive. She can move mountains, if she likes you.' }
  ],
  GENEVA: [
    { id: 'lucas_morel', name: 'Lucas Morel', role: 'colleague', title: 'Grain Analyst',
      personality: 'Detail-oriented, Swiss-German precision, dry humour.',
      greeting: 'The harvest numbers came in. Have you seen them?',
      flavour: 'Lucas has a spreadsheet for his spreadsheets.' },
    { id: 'anna_petrova', name: 'Anna Petrova', role: 'desk_rival', title: 'Crude Trader',
      personality: 'Intense, ambitious, came up through the Moscow office.',
      greeting: 'I don\'t believe in luck. Do you?',
      flavour: 'Anna traded oil through two sanctions regimes. She does not flinch.' },
    { id: 'marc_voss_jr', name: 'Marc Voss Jr.', role: 'mentor', title: 'Head of Research',
      personality: 'Thoughtful, academic, values intellectual rigour over bravado.',
      greeting: 'What are you reading?',
      flavour: 'The founder\'s nephew. He earned his seat anyway.' },
    { id: 'david_kumar', name: 'David Kumar', role: 'client', title: 'Director, Singh Trading (India)',
      personality: 'Demanding, price-sensitive, tests everyone with trick questions.',
      greeting: 'Your last call was wrong. Convince me the next one won\'t be.',
      flavour: 'Kumar imports 2m tonnes a year. He expects perfection.' },
    { id: 'helene_muller', name: 'Helene Müller', role: 'admin', title: 'Office Manager',
      personality: 'Efficient, discreet, controls access to the executive floor.',
      greeting: 'The diary is full. What do you need?',
      flavour: 'Helene decides who gets five minutes with Voss. Choose your favours carefully.' }
  ],
  SINGAPORE: [
    { id: 'wei_lin', name: 'Wei Lin', role: 'colleague', title: 'LNG Analyst',
      personality: 'Energetic, always connected, runs three group chats.',
      greeting: 'Check the Asian open — something moved.',
      flavour: 'Wei knows every broker in the Strait before they know themselves.' },
    { id: 'ravi_gupta', name: 'Ravi Gupta', role: 'desk_rival', title: 'Metals Trader',
      personality: 'Confident, client-focused, always networking.',
      greeting: 'Had dinner with three clients last night. You?',
      flavour: 'Ravi measures success in relationships. His book reflects it.' },
    { id: 'linda_ng', name: 'Linda Ng', role: 'mentor', title: 'Head of Asia Desk',
      personality: 'Calm authority, speaks quietly, everyone listens.',
      greeting: 'Tell me what you learned this week.',
      flavour: 'Linda built the Singapore desk from four people to forty. She remembers each one.' },
    { id: 'hiroshi_tanaka', name: 'Hiroshi Tanaka', role: 'client', title: 'VP Procurement, Marubeni',
      personality: 'Formal, precise, values reliability over brilliance.',
      greeting: 'We rely on your numbers being correct.',
      flavour: 'Tanaka signs contracts that move more LNG than some countries use.' },
    { id: 'nurul_ismail', name: 'Nurul Ismail', role: 'admin', title: 'Trade Operations',
      personality: 'Cheerful, efficient, makes impossible things happen before lunch.',
      greeting: 'Done. What else?',
      flavour: 'Nurul processes more trades per hour than any ops desk in the region.' }
  ],
  DUBAI: [
    { id: 'ahmed_hassan', name: 'Ahmed Hassan', role: 'colleague', title: 'Gold Analyst',
      personality: 'Warm, family-oriented, deeply connected to the souk network.',
      greeting: 'My cousin mentioned something about the DMCC yesterday.',
      flavour: 'Ahmed knows gold prices before the screen does.' },
    { id: 'layla_karimi', name: 'Layla Karimi', role: 'desk_rival', title: 'Energy Trader',
      personality: 'Ambitious, politically astute, plays the long game.',
      greeting: 'I see you\'re building a book. Interesting timing.',
      flavour: 'Layla trades crude like chess. She is always three moves ahead.' },
    { id: 'omar_rashid', name: 'Omar Rashid', role: 'mentor', title: 'Deputy MD',
      personality: 'Philosophical, generous with time, expects loyalty.',
      greeting: 'Come. Walk with me.',
      flavour: 'Omar is the MD\'s right hand. His opinion carries real weight.' },
    { id: 'priya_shah', name: 'Priya Shah', role: 'client', title: 'CIO, Khalij Investments',
      personality: 'Sharp, well-travelled, values conviction and clarity.',
      greeting: 'Give me your one best idea. You have thirty seconds.',
      flavour: 'Shah manages sovereign wealth. Her tolerance for waffle is exactly zero.' },
    { id: 'fatima_al_zahra', name: 'Fatima Al-Zahra', role: 'admin', title: 'Executive Assistant',
      personality: 'Gracious, multi-lingual, gatekeeps the executive suite.',
      greeting: 'Mr Rashid is in a meeting. Can I help?',
      flavour: 'Fatima schedules the schedules. Nothing happens without her knowing.' }
  ],
  HOUSTON: [
    { id: 'mike_dalton', name: 'Mike Dalton', role: 'colleague', title: 'Gas Analyst',
      personality: 'Loud, Texan, passionate about energy infrastructure.',
      greeting: 'You see the EIA numbers? Bullish as hell.',
      flavour: 'Dalton bleeds crude. He drives a pickup to work and makes no apologies.' },
    { id: 'jessica_park', name: 'Jessica Park', role: 'desk_rival', title: 'Crude Trader',
      personality: 'Brilliant, impatient, from a finance dynasty.',
      greeting: 'My P&L says good morning. Does yours?',
      flavour: 'Park went to Wharton, then Goldman, then here. She is always the smartest person in the room.' },
    { id: 'bill_tucker', name: 'Bill Tucker', role: 'mentor', title: 'Head of Physical Trading',
      personality: 'Old school, plain-spoken, values execution over theory.',
      greeting: 'Theory is great. Show me the ticket.',
      flavour: 'Tucker has traded every barrel from Cushing to Corpus Christi. He judges by results.' },
    { id: 'chen_wei_houston', name: 'Chen Wei', role: 'client', title: 'Director, Pacific LNG Corp',
      personality: 'Strategic, long-term thinker, hard to impress.',
      greeting: 'We are evaluating long-term supply options. What can you offer?',
      flavour: 'Chen\'s firm is building three LNG terminals. He chooses partners carefully.' },
    { id: 'maria_santos', name: 'Maria Santos', role: 'admin', title: 'Desk Coordinator',
      personality: 'Warm, organized, knows where every document is.',
      greeting: 'Morning. Coffee\'s on.',
      flavour: 'Maria runs the desk logistics. Without her, nothing gets signed, shipped, or settled.' }
  ]
}

// Get characters for a specific city
export function cityCharacters(cityId) {
  return CHARACTERS[cityId] || CHARACTERS.LONDON
}

// Get a specific character by role in current city
export function characterByRole(cityId, role) {
  return cityCharacters(cityId).find(c => c.role === role)
}

// Get relationship value for a character from state
export function characterRelationship(state, charId) {
  return (state?.characterRelationships || {})[charId] || 0
}
