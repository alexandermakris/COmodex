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
  ],

  CHICAGO: [
    { id: 'eli_goldstein', name: 'Eli Goldstein', role: 'colleague', title: 'Grains Analyst',
      personality: 'Comes alive on WASDE day. Sleeps through Fed meetings.',
      greeting: 'You watching corn at 9:30? You should be watching corn at 9:30.',
      flavour: 'Eli has been at the desk since the Obama administration. He has not missed a USDA report.' },
    { id: 'sarah_henderson', name: 'Sarah Henderson', role: 'desk_rival', title: 'Softs Trader',
      personality: 'Grew up on a farm. Knows what drought feels like before the satellite does.',
      greeting: 'Saw your soy position. Bold.',
      flavour: 'Sarah\'s family still farms 4,000 acres in Iowa. She reads the weather like other people read newspapers.' },
    { id: 'bart_reisman', name: 'Bart Reisman', role: 'mentor', title: 'Senior Trader',
      personality: 'Pre-electronic era veteran. Tells you which trades have stopped, not just where prices are.',
      greeting: 'Pit days were better. Don\'t tell anyone I said that.',
      flavour: 'Bart traded soybeans by hand signal for fifteen years before screens took over. He still gestures when he talks.' },
    { id: 'angela_meyer', name: 'Angela Meyer', role: 'client', title: 'Procurement, Kellogg North America',
      personality: 'Pragmatic, schedule-driven, terrible at small talk.',
      greeting: 'We need three hundred thousand bushels by Q3. What\'s your offer?',
      flavour: 'Angela buys corn for one of the largest cereal makers in the country. She does not negotiate twice.' },
    { id: 'lou_donovan', name: 'Lou Donovan', role: 'admin', title: 'Desk Operations',
      personality: 'Chicago-Irish, sharp tongue, deeply loyal to the people he likes.',
      greeting: 'You take the El in? Stupid weather day for it.',
      flavour: 'Lou has been on the floor since 1991. He knows every clerk, every clearing officer, every regulator.' }
  ],

  NEW_YORK: [
    { id: 'layla_khoury', name: 'Layla Khoury', role: 'colleague', title: 'Macro PM',
      personality: 'Ex-Fed researcher. Calls regime shifts six weeks before the FT writes about them.',
      greeting: 'I have a theory. You have eight minutes.',
      flavour: 'Layla left a tenure-track job at NYU to trade. She has not regretted it.' },
    { id: 'marcus_vance', name: 'Marcus Vance', role: 'desk_rival', title: 'Metals Options Trader',
      personality: 'Trinidadian, quiet, the desk\'s best after the third coffee.',
      greeting: 'You see what gold did overnight?',
      flavour: 'Marcus rarely speaks before 10am. By noon he has reshaped his book three times.' },
    { id: 'rachel_mendel', name: 'Rachel Mendel', role: 'mentor', title: 'Head of Trading',
      personality: 'Steely, principled, decides on judgement rather than committee.',
      greeting: 'Sit down. Tell me what\'s wrong.',
      flavour: 'Rachel survived three regime changes and two firm collapses. She does not flinch.' },
    { id: 'jeremy_pak', name: 'Jeremy Pak', role: 'client', title: 'Pension CIO',
      personality: 'Long-horizon, asks hard questions, never raises his voice.',
      greeting: 'I want a thesis I can defend to my board.',
      flavour: 'Jeremy allocates capital from a $40bn pension fund. His memory is long and unkind to bad calls.' },
    { id: 'angie_russo', name: 'Angie Russo', role: 'admin', title: 'Floor Operations Manager',
      personality: 'Brooklyn-direct, profane, somehow universally beloved.',
      greeting: 'You\'re late. Coffee\'s on the desk.',
      flavour: 'Angie has worked through every CEO since 2003. Each one has been her favourite, briefly.' }
  ],

  SHANGHAI: [
    { id: 'yang_mei', name: 'Yang Mei', role: 'colleague', title: 'Iron Ore Specialist',
      personality: 'Reads every steel-mill inventory report. Speaks to mill managers daily.',
      greeting: 'Tangshan is heating up. You should look.',
      flavour: 'Mei knows the Mainland\'s iron flows better than the official statistics do. Sometimes much better.' },
    { id: 'henry_liu', name: 'Henry Liu', role: 'desk_rival', title: 'Copper PM',
      personality: 'Stanford MBA. Bridges Shanghai and London. Both sides distrust him slightly.',
      greeting: 'You London people are still wrong about copper.',
      flavour: 'Henry came back from a decade in California to take over the metals desk. He has opinions about both worlds.' },
    { id: 'wu_kang', name: 'Wu Kang', role: 'mentor', title: 'Senior Trader',
      personality: 'Pre-reform-era veteran. Quiet authority. Decides slowly, decisively.',
      greeting: 'You hurry. That is fine. I will not.',
      flavour: 'Wu has traded through three Chinese leaders. He has never been wrong about the long arc.' },
    { id: 'zhang_li', name: 'Zhang Li', role: 'client', title: 'Procurement, Baowu Steel',
      personality: 'Disciplined, hierarchical, requires written records of every conversation.',
      greeting: 'My superior asks for an offer in writing.',
      flavour: 'Zhang represents one of the largest steel concerns on earth. He does not improvise.' },
    { id: 'feng_qing', name: 'Feng Qing', role: 'admin', title: 'Desk Coordinator',
      personality: 'Efficient, warm, knows every regulator by their nicknames.',
      greeting: 'You forgot the customs forms again.',
      flavour: 'Feng has translated, organised, and quietly rescued the desk from incidents for twelve years.' }
  ],

  SAO_PAULO: [
    { id: 'camila_souza', name: 'Camila Souza', role: 'colleague', title: 'Coffee + Sugar PM',
      personality: 'Third-generation trader. Reads weather better than the weatherman.',
      greeting: 'Frost watch on Minas. You hedged?',
      flavour: 'Camila grew up in Santos. Her grandfather traded coffee on the Bolsa before computers existed.' },
    { id: 'pedro_almeida', name: 'Pedro Almeida', role: 'desk_rival', title: 'Soybean Broker',
      personality: 'Connected to every Mato Grosso farm. Owns three of them.',
      greeting: 'You buying soy? Talk to me first.',
      flavour: 'Pedro is not technically on the desk. But nothing in soy gets done without his sign-off.' },
    { id: 'isabela_lima', name: 'Isabela Lima', role: 'mentor', title: 'Head of Softs',
      personality: 'Calm, strategic, has navigated three Brazilian presidents.',
      greeting: 'You are angry. Sit. We will think first.',
      flavour: 'Isabela has been Costa\'s deputy for nineteen years. The desk\'s temperament is hers, not his.' },
    { id: 'rafael_torres', name: 'Rafael Torres', role: 'client', title: 'Procurement, JBS',
      personality: 'Hard-nosed, volume-driven, allergic to romance about the harvest.',
      greeting: 'Show me your hedge book. I want numbers.',
      flavour: 'Rafael buys for one of the largest protein companies in the world. He thinks in shipments per hour.' },
    { id: 'thiago_costa', name: 'Thiago Costa', role: 'admin', title: 'Desk Operations',
      personality: 'Cheerful, unflappable, fluent in five settlement systems.',
      greeting: 'Bom dia. Want coffee from the good place?',
      flavour: 'Thiago is Costa\'s nephew but earned the seat. He runs the desk\'s back office like clockwork.' }
  ],

  LAGOS: [
    { id: 'adaeze_okonkwo', name: 'Adaeze Okonkwo', role: 'colleague', title: 'Crude Flows Lead',
      personality: 'Knows every Niger Delta operator. Has survived three attempts to undermine her.',
      greeting: 'Bonny Light is moving. Watch the spread.',
      flavour: 'Adaeze worked her way up from a Port Harcourt back office. She is now indispensable.' },
    { id: 'kingsley_eze', name: 'Kingsley Eze', role: 'desk_rival', title: 'FX + Sanctions Arb',
      personality: 'Brilliant. Slightly dangerous. Owns a Lagos nightclub on the side.',
      greeting: 'You hear what Naira did overnight? Wild.',
      flavour: 'Kingsley\'s second business pays better than the first, allegedly. He does not discuss it on the desk.' },
    { id: 'ifeanyi_okafor', name: 'Ifeanyi Okafor', role: 'mentor', title: 'Senior Physical Trader',
      personality: 'Veteran. Saw the oil-glut decade. Trades on instinct that always turns out to be informed.',
      greeting: 'Patience. The cargo always moves.',
      flavour: 'Ifeanyi has been in West African crude for thirty years. He has not been wrong since 2014.' },
    { id: 'amaka_obi', name: 'Amaka Obi', role: 'client', title: 'NNPC Liaison',
      personality: 'Polished, opaque, never gives a clear answer in a public meeting.',
      greeting: 'We have heard your proposal. We will respond.',
      flavour: 'Amaka represents the national oil company. The desk has been trying to read her for a decade.' },
    { id: 'tunde_bello', name: 'Tunde Bello', role: 'admin', title: 'Operations Lead',
      personality: 'Encyclopaedic, dry sense of humour, runs the desk\'s logistics through pure willpower.',
      greeting: 'You owe me three signed B/Ls. From last week.',
      flavour: 'Tunde keeps the desk running through Lagos traffic, customs delays, and three different regulators.' }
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
