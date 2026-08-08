// Career event library — BitLife-style narrative events that fire during the daily loop.
// Each event has a trigger condition, punchy second-person text, 2-3 choices,
// and consequences (stat deltas, cash delta, energy delta, relationship deltas, journal note).
//
// Trigger shapes:
//   { always: true, weight: 0.3 }               — fires on any day with given probability
//   { minRank: 'junior' }                        — only fires at or above this rank
//   { maxRank: 'analyst' }                       — only fires at or below this rank
//   { minDay: 10 }                               — fires only after N days played
//   { commodity: 'CRUDE', movePct: 3 }           — fires when commodity moved ≥ movePct% today
//   { dayOfWeek: 0 }                             — 0=Mon … 4=Fri
//   Multiple keys are ANDed together.

export const CAREER_EVENTS = [

  // ─────────────────────────────────────────────
  // DESK LIFE  (10 events)
  // ─────────────────────────────────────────────

  {
    id: 'hungover_monday',
    category: 'DESK LIFE',
    trigger: { always: true, weight: 0.25, dayOfWeek: 0 },
    text: "You arrive Monday with a splitting headache. Someone's desk terminal is turned up to full volume and they are playing it like a musical instrument.",
    choices: [
      {
        label: "Power through. Coffee and pride.",
        outcome: { energy: -10, note: "You trade through the fog. Somehow your P&L holds together." }
      },
      {
        label: "Skip the morning brief, grab coffee.",
        outcome: { knowledge: -1, energy: +5, note: "You miss the crude signal. It runs 2% by lunch." }
      },
    ]
  },

  {
    id: 'wrong_order_food',
    category: 'DESK LIFE',
    trigger: { always: true, weight: 0.2 },
    text: "Your desk lunch arrives. It is definitively not what you ordered. The delivery driver is already gone. You are holding a pulled pork wrap and you are lactose intolerant, or so you've told people.",
    choices: [
      {
        label: "Eat it. You're hungry.",
        outcome: { energy: -5, note: "Regrettable. You spend an hour not thinking about crude." }
      },
      {
        label: "Leave it. Resentfully eat a protein bar.",
        outcome: { energy: -2, note: "You are technically fine. Emotionally complicated." }
      },
    ]
  },

  {
    id: 'terminal_lag',
    category: 'DESK LIFE',
    trigger: { always: true, weight: 0.2 },
    text: "Your desk terminal is lagging. Two-second delay on live prices. The IT ticket you filed three weeks ago says 'in review'. The market is moving.",
    choices: [
      {
        label: "Call IT directly. Make it their problem.",
        outcome: { energy: -5, note: "They reset something. It works. You got thirty minutes back, at least." }
      },
      {
        label: "Trade anyway. Estimate the spread.",
        outcome: { knowledge: -1, note: "You get filled. The price was not what you thought it was." }
      },
      {
        label: "Use a colleague's terminal. Owe them a favour.",
        outcome: { energy: +5, note: "Crisis averted. You'll buy them a coffee for a week." }
      },
    ]
  },

  {
    id: 'fire_alarm_drill',
    category: 'DESK LIFE',
    trigger: { always: true, weight: 0.12 },
    text: "Fire alarm. Third time this month. Everyone shuffles out to the pavement. The desk is flat but you left a limit order live. Outside, it's raining.",
    choices: [
      {
        label: "Wait it out. Order will be fine.",
        outcome: { energy: -5, note: "Order fills. Position goes against you for twenty minutes before recovering." }
      },
      {
        label: "Run back up and cancel the order. Security says no.",
        outcome: { energy: -15, note: "You argue with a security guard in the rain. The order fills while you're distracted." }
      },
    ]
  },

  {
    id: 'open_plan_noise',
    category: 'DESK LIFE',
    trigger: { always: true, weight: 0.22 },
    text: "The graduate team next door is celebrating someone's birthday with a song, a cake, and whatever passes for enthusiasm at 10am. You are mid-thesis. You lose the thread.",
    choices: [
      {
        label: "Put headphones in. Signal: do not disturb.",
        outcome: { energy: +3, knowledge: +1, note: "You finish the note. The thesis holds." }
      },
      {
        label: "Go over and say something.",
        outcome: { energy: -5, note: "It does not land the way you intended. Back to the screen." }
      },
    ]
  },

  {
    id: 'early_morning_edge',
    category: 'DESK LIFE',
    trigger: { always: true, weight: 0.18, dayOfWeek: 2 },
    text: "You're in at 6:45am, first one on the floor. The markets are quiet. You have forty minutes of uninterrupted thinking time before the desk fills up.",
    choices: [
      {
        label: "Read the overnight flow. Build a view.",
        outcome: { knowledge: +2, energy: -5, note: "By the time the desk arrives, you already know what you think." }
      },
      {
        label: "Do admin. Clear the queue.",
        outcome: { energy: +5, note: "Emails answered. Calendar clean. Mentally, you're still warming up." }
      },
    ]
  },

  {
    id: 'bad_coffee_machine',
    category: 'DESK LIFE',
    trigger: { always: true, weight: 0.25 },
    text: "The office espresso machine is broken. There's a jar of instant on the counter with a Post-it that says 'Sorry'. You need caffeine. The nearest coffee shop is seven minutes away.",
    choices: [
      {
        label: "Walk. You need the air anyway.",
        outcome: { energy: +8, note: "Eight minutes of human experience. You return a slightly better person." }
      },
      {
        label: "Drink the instant. It's fine. It's fine.",
        outcome: { energy: -3, note: "It is not fine." }
      },
    ]
  },

  {
    id: 'printer_jammed',
    category: 'DESK LIFE',
    trigger: { always: true, weight: 0.15 },
    text: "You need to print a client research pack. The printer jams on page three of thirty. It always jams on page three. The paper is wedged somewhere internal and structural.",
    choices: [
      {
        label: "Fix it yourself. How hard can it be.",
        outcome: { energy: -10, note: "Twenty minutes, a paper cut, and quiet satisfaction." }
      },
      {
        label: "Send it digitally instead. This is the future.",
        outcome: { energy: +5, note: "Client responds: 'I prefer hard copy.' You do not reply." }
      },
    ]
  },

  {
    id: 'standing_desk_war',
    category: 'DESK LIFE',
    trigger: { always: true, weight: 0.18 },
    text: "Someone commandeered the only standing desk on the floor while you were in the bathroom. They've made themselves comfortable. They have a coffee and a plant.",
    choices: [
      {
        label: "Politely reclaim it. It's yours.",
        outcome: { energy: -5, note: "There is a negotiation. You win. The plant stays." }
      },
      {
        label: "Let it go. Pick your battles.",
        outcome: { energy: +2, note: "You return to your seat. You think about this later." }
      },
    ]
  },

  {
    id: 'eod_position_forgotten',
    category: 'DESK LIFE',
    trigger: { always: true, weight: 0.2 },
    text: "It's 4:55pm and you realise you left a small position open overnight. Nothing dramatic, but you didn't mean to. Asia opens in three hours.",
    choices: [
      {
        label: "Close it out now. Sleep better.",
        outcome: { energy: +5, note: "Flat. You'll never know what happened. That's fine." }
      },
      {
        label: "Leave it. The sizing is right, the thesis is intact.",
        outcome: { note: "You check your phone at 2am. The position is flat. You go back to sleep." }
      },
    ]
  },

  // ─────────────────────────────────────────────
  // COLLEAGUES  (10 events)
  // ─────────────────────────────────────────────

  {
    id: 'webb_taunts',
    category: 'COLLEAGUE',
    characters: ['marcus_webb'],
    trigger: { always: true, weight: 0.35 },
    text: "Marcus Webb leans over his monitor: 'Still short natgas? Interesting call.' He doesn't elaborate. He never does. He just lets the comment sit in the air between you.",
    choices: [
      {
        label: "Ignore him. Eyes on the screen.",
        outcome: { note: "You stare at your blotter. The position holds." }
      },
      {
        label: "Ask what he knows.",
        outcome: { note: "He smiles and says 'Nothing. Good luck though.' He means the opposite of good luck." }
      },
      {
        label: "Tell him you've seen the storage data.",
        outcome: { knowledge: +1, note: "He nods slowly. Either you impressed him or you confirmed something he already knew." }
      },
    ]
  },

  {
    id: 'webb_right_again',
    category: 'COLLEAGUE',
    characters: ['marcus_webb'],
    trigger: { always: true, weight: 0.25 },
    text: "Marcus Webb's call from last week was right. Crude moved exactly as he said. He's not gloating — that would be too obvious. He's just very, very quiet in that specific way.",
    choices: [
      {
        label: "Acknowledge it. 'Good call, Marcus.'",
        outcome: { note: "He nods. Relationship +1 whether you like it or not." }
      },
      {
        label: "Say nothing. Concentrate on your own book.",
        outcome: { note: "He knows. You know he knows. This is fine." }
      },
    ]
  },

  {
    id: 'sarah_saves_you',
    category: 'COLLEAGUE',
    characters: ['sarah_chen'],
    trigger: { always: true, weight: 0.3 },
    text: "Sarah Chen drops a note on your desk — a one-pager on copper positioning she built last night. 'Thought you'd want to see this before the open.' The data is very good.",
    choices: [
      {
        label: "Use it. Trade accordingly.",
        outcome: { knowledge: +2, note: "The copper note pays off. You owe Sarah a decent lunch." }
      },
      {
        label: "Thank her but stick with your own view.",
        outcome: { note: "You're polite. She's professional. Your copper trade goes sideways by 1%." }
      },
    ]
  },

  {
    id: 'sarah_wrong_call',
    category: 'COLLEAGUE',
    characters: ['sarah_chen'],
    trigger: { always: true, weight: 0.2 },
    text: "Sarah Chen's wheat note from Monday said 'cautiously bullish'. It's now Friday and wheat is down 3%. She hasn't said anything. You haven't said anything. The note is still on your desk.",
    choices: [
      {
        label: "Bring it up in the debrief. Talk through what she missed.",
        outcome: { knowledge: +1, note: "She appreciates it. She doesn't thank you, but she appreciates it." }
      },
      {
        label: "Leave it. Everyone has bad weeks.",
        outcome: { note: "You bin the note. She'll figure it out herself." }
      },
    ]
  },

  {
    id: 'kevin_md_walks_by',
    category: 'COLLEAGUE',
    characters: ['kevin'],
    trigger: { always: true, weight: 0.3 },
    text: "Kevin, the MD, stops behind your monitor. He doesn't say anything for a few seconds. Just looks at your positions. Then: 'Comfortable with that size?' He walks away before you can answer.",
    choices: [
      {
        label: "Reduce the position. He saw something.",
        outcome: { energy: -5, note: "You trim. Nothing happens. But you sleep easier." }
      },
      {
        label: "Hold. The thesis is solid.",
        outcome: { note: "Position runs your way by afternoon. Kevin doesn't mention it." }
      },
    ]
  },

  {
    id: 'kevin_praise',
    category: 'COLLEAGUE',
    characters: ['kevin'],
    trigger: { always: true, weight: 0.18 },
    text: "Kevin stops at your desk. 'That gold trade last week. Walk me through it.' He's holding a coffee. He looks like he's already decided something.",
    choices: [
      {
        label: "Walk him through it clearly. Thesis, entry, sizing.",
        outcome: { knowledge: +1, note: "He listens, nods, and says 'Good.' That's a lot, from Kevin." }
      },
      {
        label: "Deflect. 'Just followed the real rate signal.'",
        outcome: { note: "He tilts his head. 'Know your own trades.' He moves on." }
      },
    ]
  },

  {
    id: 'james_mentor_chat',
    category: 'COLLEAGUE',
    characters: ['james'],
    trigger: { always: true, weight: 0.28 },
    text: "James pulls you into the small meeting room at the end of the floor — the one that smells faintly of old carpet and old decisions. He says: 'Biggest thing I ever learned on this desk was when to do nothing. You learning that yet?'",
    choices: [
      {
        label: "'Yes. Starting to.'",
        outcome: { knowledge: +1, note: "He nods. 'Good. Most people learn it too late or not at all.'" }
      },
      {
        label: "'I prefer to stay active. Keeps the edge sharp.'",
        outcome: { note: "He smiles dryly. 'You'll figure it out.' He's not convinced you will." }
      },
    ]
  },

  {
    id: 'james_war_story',
    category: 'COLLEAGUE',
    characters: ['james'],
    trigger: { always: true, weight: 0.22 },
    text: "James tells you about a trade he made in 2008. He lost more money in one day than you will make in five years. He is not upset about this. He is almost cheerful.",
    choices: [
      {
        label: "Ask how he recovered.",
        outcome: { knowledge: +2, note: "'You don't recover. You rebuild from scratch and the second version is better.' He means it." }
      },
      {
        label: "Just listen. Some stories don't need a response.",
        outcome: { note: "He finishes the story, drinks his coffee, and goes back to work." }
      },
    ]
  },

  {
    id: 'new_grad_question',
    category: 'COLLEAGUE',
    trigger: { always: true, weight: 0.25, minDay: 20 },
    text: "A new graduate rotator stops at your desk. She asks how you decide position size. She has a notepad. She looks genuinely eager. It's almost disarming.",
    choices: [
      {
        label: "Explain your sizing framework properly.",
        outcome: { knowledge: +1, energy: -5, note: "Teaching it out loud clarifies your own thinking. Useful." }
      },
      {
        label: "Give her the short version. 'Risk-reward and conviction.'",
        outcome: { note: "She writes it down. It's enough for now." }
      },
      {
        label: "Point her at James. He's better at this.",
        outcome: { note: "She thanks you and goes. Probably the right call." }
      },
    ]
  },

  {
    id: 'webb_bet',
    category: 'COLLEAGUE',
    characters: ['marcus_webb'],
    trigger: { always: true, weight: 0.2, minDay: 15 },
    text: "Marcus Webb challenges you to a week-long P&L competition. Ten quid. He says it like it's nothing. It is not nothing. He hasn't lost one of these in three years.",
    choices: [
      {
        label: "Accept. You're due a good week.",
        outcome: { energy: +5, note: "You both know it's not really about the ten quid. You trade sharper all week." }
      },
      {
        label: "Decline. Not the right mindset.",
        outcome: { note: "He shrugs. 'Fair enough.' He respects it, probably." }
      },
    ]
  },

  // ─────────────────────────────────────────────
  // CLIENT DRAMA  (8 events)
  // ─────────────────────────────────────────────

  {
    id: 'client_complaint',
    category: 'CLIENT',
    trigger: { always: true, weight: 0.25, minDay: 10 },
    text: "A client calls. He's angry about last week's copper recommendation. Says you cost him money. He's using a very controlled voice, which is somehow worse than shouting.",
    choices: [
      {
        label: "Apologise and move on.",
        outcome: { note: "He hangs up unimpressed. The relationship is fine. Just bruised." }
      },
      {
        label: "Stand by the call — the thesis was right, the timing was off.",
        outcome: { knowledge: +1, note: "He pauses. Then: 'Alright. Fair point.' He actually respects it." }
      },
      {
        label: "Promise him a better idea next week.",
        outcome: { cash: -200, note: "You buy him lunch to smooth it over. He orders the expensive thing." }
      },
    ]
  },

  {
    id: 'client_new_money',
    category: 'CLIENT',
    trigger: { always: true, weight: 0.2, minDay: 15 },
    text: "A new client wants to open an account. He has significant capital and wants aggressive returns. He also wants daily calls, weekly reports, and 'full transparency on every trade.' He seems nice.",
    choices: [
      {
        label: "Take the mandate. Capital is capital.",
        outcome: { energy: -15, note: "He calls every morning. Every morning. You start dreading your phone." }
      },
      {
        label: "Politely decline. Not the right fit.",
        outcome: { note: "You explain your minimum contact expectations. He goes elsewhere. You feel fine about this." }
      },
    ]
  },

  {
    id: 'client_lunch',
    category: 'CLIENT',
    trigger: { always: true, weight: 0.22, minDay: 5 },
    text: "A long-standing client invites you for lunch. She runs a mid-size family office. She's smart, well-read, and has opinions on every market you cover. Lunch will be two hours minimum.",
    choices: [
      {
        label: "Go. Relationships matter.",
        outcome: { energy: -10, note: "Two and a half hours. She has a view on natgas that is actually interesting." }
      },
      {
        label: "Send your apologies. Desk is busy.",
        outcome: { note: "She understands. She calls James instead. You wonder what they talked about." }
      },
    ]
  },

  {
    id: 'client_calls_wrong_time',
    category: 'CLIENT',
    trigger: { always: true, weight: 0.28 },
    text: "A client calls at 8:55am, five minutes before the European open. He wants to talk about his overall portfolio allocation. This is not a five-minute conversation.",
    choices: [
      {
        label: "Take the call. The open can wait.",
        outcome: { energy: -10, knowledge: -1, note: "You miss the open. He rambles. The market moved without you." }
      },
      {
        label: "'I'll call you back at noon — open is in five minutes.'",
        outcome: { note: "He's a little surprised. He calls back at noon. You were right to wait." }
      },
    ]
  },

  {
    id: 'client_trades_against',
    category: 'CLIENT',
    trigger: { always: true, weight: 0.18, minDay: 20 },
    text: "You find out a client has been taking the opposite side of your commodity recommendations with another broker. He's been long when you said short. He's up. You're down. He hasn't mentioned this.",
    choices: [
      {
        label: "Confront him about it directly.",
        outcome: { note: "He says he 'maintains multiple perspectives.' You say nothing further. Respect, technically." }
      },
      {
        label: "Say nothing. Reevaluate your thesis instead.",
        outcome: { knowledge: +1, note: "You spend the evening questioning everything. By morning, your view is sharper." }
      },
    ]
  },

  {
    id: 'client_sends_gift',
    category: 'CLIENT',
    trigger: { always: true, weight: 0.15, minDay: 30 },
    text: "A client sends a bottle of single malt to the desk. Card says: 'For the crude call. Well done.' The gift register exists. You are aware of the gift register.",
    choices: [
      {
        label: "Log it in the gift register. Compliance first.",
        outcome: { note: "Paperwork filed. The whisky sits on the desk and everyone looks at it." }
      },
      {
        label: "Share it with the desk at end of week. Quietly.",
        outcome: { energy: +5, note: "Friday 5pm. Nobody asks too many questions. It was a good week." }
      },
    ]
  },

  {
    id: 'client_panicking',
    category: 'CLIENT',
    trigger: { always: true, weight: 0.3, minDay: 5 },
    text: "A client calls in a panic. The market is down 2% and he wants to exit everything. He's using words like 'catastrophic' and 'crisis'. The market is down 2%. He's been a client for four years.",
    choices: [
      {
        label: "Talk him down. The thesis is intact.",
        outcome: { energy: -10, note: "Twenty-two minutes on the phone. He holds. By close, it's recovered 1%." }
      },
      {
        label: "Execute the exit if he insists. He's the client.",
        outcome: { note: "You exit. The position recovers by end of week. He doesn't mention this." }
      },
      {
        label: "Offer to halve the position as a compromise.",
        outcome: { energy: -5, note: "He agrees. Half the pain, half the recovery. He's happier." }
      },
    ]
  },

  {
    id: 'client_wants_tip',
    category: 'CLIENT',
    trigger: { always: true, weight: 0.2, minDay: 25 },
    text: "A client calls and says he's 'heard something' about gold. He wants to know if you've heard the same thing. He's being deliberately vague. This feels like a test of some kind.",
    choices: [
      {
        label: "Say you only trade on public data and your own analysis.",
        outcome: { knowledge: +1, note: "He backs off. Probably the right answer regardless." }
      },
      {
        label: "Ask what he's heard.",
        outcome: { note: "He tells you something that turns out to be already in the public domain. Anticlimactic." }
      },
    ]
  },

  // ─────────────────────────────────────────────
  // MARKET MOMENTS  (7 events)
  // ─────────────────────────────────────────────

  {
    id: 'crude_spike',
    category: 'MARKET',
    trigger: { commodity: 'CRUDE', movePct: 3 },
    text: "Crude just ripped 3% in twenty minutes. The desk goes quiet. Everyone's checking their screens simultaneously. Somewhere a phone is ringing and nobody's answering it.",
    choices: [
      {
        label: "You're long. Ride it.",
        outcome: { note: "You sit on your hands. Try not to grin. Discipline looks the same as calm from the outside." }
      },
      {
        label: "Take half the profit. Smart money exits into strength.",
        outcome: { cash: +500, note: "Half out. Clean. The other half continues to run." }
      },
      {
        label: "You're short. This is bad.",
        outcome: { energy: -15, note: "You stare at the loss counter. The next fifteen minutes are very long." }
      },
    ]
  },

  {
    id: 'gold_flash_crash',
    category: 'MARKET',
    trigger: { commodity: 'GOLD', movePct: 2.5 },
    text: "Gold dropped $40 in about ninety seconds. No news, no catalyst anyone can identify. The word 'fat finger' is being said by three people simultaneously. Your position is offside.",
    choices: [
      {
        label: "Stay calm. Wait for a bounce.",
        outcome: { note: "It recovers $25 in the next hour. You didn't panic. Good." }
      },
      {
        label: "Exit at market. Protect the book.",
        outcome: { note: "You take the loss. The price bounces twenty minutes later. You sit with that." }
      },
    ]
  },

  {
    id: 'natgas_storage_surprise',
    category: 'MARKET',
    trigger: { commodity: 'NATGAS', movePct: 4 },
    text: "The EIA storage report came in way below expectations. Natgas is up 4.5% in the last hour. The desk is loud. Everyone has a view. Half of them contradict each other.",
    choices: [
      {
        label: "Buy into the move — momentum is real.",
        outcome: { note: "You join the trade. It runs another 1% before stalling. Not bad." }
      },
      {
        label: "Wait for the pullback. Don't chase.",
        outcome: { knowledge: +1, note: "The pullback comes. You get a better entry. James nods." }
      },
    ]
  },

  {
    id: 'copper_china_news',
    category: 'MARKET',
    trigger: { commodity: 'COPPER', movePct: 2 },
    text: "A Chinese PMI release just dropped and it's better than expected by a meaningful margin. Copper is moving. Everyone on the desk is suddenly very interested in infrastructure spending data they weren't reading twenty minutes ago.",
    choices: [
      {
        label: "Add to your copper long. Momentum + macro aligned.",
        outcome: { note: "You add. The position runs a further 1.5% into close." }
      },
      {
        label: "Hold what you have. No chasing.",
        outcome: { note: "Your existing position does fine. You resist the urge to add at the top." }
      },
      {
        label: "Take profit. PMI surprise is already priced.",
        outcome: { cash: +300, note: "You exit into strength. It runs another 0.8% after you're out. Still: clean." }
      },
    ]
  },

  {
    id: 'wheat_black_sea',
    category: 'MARKET',
    trigger: { commodity: 'WHEAT', movePct: 3 },
    text: "Wheat is up 3% on Black Sea corridor disruption reports. The desk's agricultural specialist is on holiday. Everyone is looking at you like you know something. You don't, particularly.",
    choices: [
      {
        label: "Tell them what you know: thesis, risk, your position.",
        outcome: { knowledge: +1, note: "The desk respects the transparency. Sarah takes notes." }
      },
      {
        label: "Say nothing. Let the screen speak.",
        outcome: { note: "You look at your monitor. The room works itself out." }
      },
    ]
  },

  {
    id: 'flash_crash_general',
    category: 'MARKET',
    trigger: { always: true, weight: 0.08, minDay: 30 },
    text: "Every commodity on the screen just dropped 1.5% simultaneously. No news, no catalyst. The words 'algos' and 'liquidation' and 'who's selling?' are moving through the floor like a wave.",
    choices: [
      {
        label: "Don't touch anything. Wait for clarity.",
        outcome: { note: "It recovers in forty minutes. You did the right thing by doing nothing." }
      },
      {
        label: "This is the buy. Add across your existing longs.",
        outcome: { note: "Big call. Markets recover within the hour. You look decisive. You were also lucky." }
      },
      {
        label: "Reduce all positions immediately. Capital preservation.",
        outcome: { energy: -5, note: "You're flat when it recovers. Safe. Also: missed. You sit with that." }
      },
    ]
  },

  {
    id: 'opec_announcement',
    category: 'MARKET',
    trigger: { always: true, weight: 0.15, minDay: 10 },
    text: "OPEC just announced a surprise production cut. Crude is moving. The headline crossed two minutes ago and price is already up 2.1%. Your positioning was built before this.",
    choices: [
      {
        label: "You're long. Let it ride.",
        outcome: { note: "The move continues. This is what good positioning feels like." }
      },
      {
        label: "You're short. Cut the loss now before it gets worse.",
        outcome: { energy: -10, note: "You close it. The rest of the day is quieter. Loss is manageable." }
      },
      {
        label: "Fade the initial spike — overreaction is likely.",
        outcome: { knowledge: +1, note: "The fade works. OPEC cuts are often priced before the announcement. You knew that." }
      },
    ]
  },

  // ─────────────────────────────────────────────
  // PERSONAL  (5 events)
  // ─────────────────────────────────────────────

  {
    id: 'late_night',
    category: 'PERSONAL',
    trigger: { always: true, weight: 0.2 },
    text: "It's 9pm. You're still at the desk. Asia is opening. There's a position you want to watch through the Tokyo session. You could also go home. The position is sized correctly.",
    choices: [
      {
        label: "Stay. There's a move coming.",
        outcome: { energy: -20, knowledge: +1, note: "You're right. There is a move. You catch it. You are exhausted tomorrow." }
      },
      {
        label: "Go home. The position is sized right.",
        outcome: { energy: +10, note: "You sleep. The position behaves exactly as modelled. This was the right call." }
      },
    ]
  },

  {
    id: 'weekend_work',
    category: 'PERSONAL',
    trigger: { always: true, weight: 0.22, dayOfWeek: 4 },
    text: "It's Friday evening and Kevin has asked if you can 'put together some thoughts on crude for Monday'. Not required. Just thoughts. It's 6:30pm. You have plans.",
    choices: [
      {
        label: "Cancel the plans. Do the work.",
        outcome: { energy: -15, knowledge: +2, note: "The note is good. Monday morning, Kevin reads it in the first five minutes." }
      },
      {
        label: "Do it Sunday evening. Keep Friday.",
        outcome: { energy: -5, note: "Sunday. Two hours. You send it at 9pm. Kevin responds Monday: 'Good.'" }
      },
      {
        label: "Don't do it. It wasn't required.",
        outcome: { note: "Kevin doesn't mention it Monday. You're not sure if that's fine or not fine." }
      },
    ]
  },

  {
    id: 'gym_or_desk',
    category: 'PERSONAL',
    trigger: { always: true, weight: 0.25 },
    text: "Your calendar shows a lunch gym slot you blocked out three weeks ago when you were feeling optimistic about your work-life balance. The desk is quiet. The markets are choppy. You could actually go.",
    choices: [
      {
        label: "Go. You'll be back in an hour.",
        outcome: { energy: +15, note: "You go. You're back in an hour. You feel measurably better for the rest of the afternoon." }
      },
      {
        label: "Stay. Something always comes up.",
        outcome: { energy: -5, note: "Nothing comes up. You eat your desk lunch and look at the gym slot with mild regret." }
      },
    ]
  },

  {
    id: 'commute_delay',
    category: 'PERSONAL',
    trigger: { always: true, weight: 0.2 },
    text: "Tube's down. Signal failure somewhere between you and the office. You're on a bus. You're going to be twenty minutes late to the morning brief. Your phone has no signal.",
    choices: [
      {
        label: "Message the desk from the bus. Let them know.",
        outcome: { energy: -5, note: "James says 'happens to everyone'. Kevin says nothing. You read that as neutral." }
      },
      {
        label: "Just get in as fast as possible. No message.",
        outcome: { energy: -10, note: "You arrive flustered. Nobody particularly cares. You care more than they do." }
      },
    ]
  },

  // ─────────────────────────────────────────────
  // ADDED PASS — 20 events
  // ─────────────────────────────────────────────

  {
    id: 'desk_keyboard_pint',
    category: 'DESK LIFE',
    trigger: { always: true, weight: 0.18 },
    text: "You've put a pint down on a colleague's desk. He picks it up, drinks half, and hands it back. He hasn't broken eye contact with his screen.",
    choices: [
      { label: "Take the pint back. Say nothing.", outcome: { note: "You drink the rest at your desk. The thesis on copper holds." } },
      { label: "Buy him a fresh one at the close.", outcome: { cash: -7, note: "He nods. A debt cleared before it became one." } },
    ]
  },
  {
    id: 'desk_aircon_war',
    category: 'DESK LIFE',
    trigger: { always: true, weight: 0.16 },
    text: "Someone has set the floor air-con to 17 degrees. The traders nearest the vent are wearing fleeces. You can see your breath, almost.",
    choices: [
      { label: "Walk to facilities. Politely escalate.", outcome: { energy: -5, note: "Reset to 21. Three traders glare at you for a week." } },
      { label: "Put a jumper on. Trade through.", outcome: { note: "Your fingers are cold. The book is fine." } },
    ]
  },
  {
    id: 'desk_calendar_double',
    category: 'DESK LIFE',
    trigger: { always: true, weight: 0.18 },
    text: "Your calendar shows two meetings at 11. One is an internal risk review. The other is a junior asking for fifteen minutes.",
    choices: [
      { label: "Reschedule the junior. Risk takes priority.", outcome: { note: "You send a polite reschedule. She replies 'no worries' with a full stop." } },
      { label: "Skip risk. The junior asked first.", outcome: { knowledge: -1, note: "Risk noticed. Risk always notices." } },
      { label: "Send a deputy to risk. Take the junior.", outcome: { knowledge: +1, note: "She had a real question. You're glad you took it." } },
    ]
  },
  {
    id: 'colleague_sarah_pitch',
    category: 'COLLEAGUE',
    characters: ['sarah_chen'],
    trigger: { always: true, weight: 0.22 },
    text: "Sarah Chen has been working a wheat thesis for three weeks. She wants you to co-pitch it to Kevin on Friday.",
    choices: [
      { label: "Co-pitch. Share the credit honestly.", outcome: { knowledge: +1, note: "Kevin signs off. Sarah remembers who showed up." } },
      { label: "Tell her to pitch it solo. It's her idea.", outcome: { note: "She does. He approves. She's quietly grateful." } },
    ]
  },
  {
    id: 'colleague_webb_loss',
    category: 'COLLEAGUE',
    characters: ['marcus_webb'],
    trigger: { always: true, weight: 0.18, minDay: 12 },
    text: "Marcus Webb has had a bad week. He's down meaningfully on natgas. He's at his desk after-hours, just staring at the curve.",
    choices: [
      { label: "Sit down. Ask if he wants to talk through it.", outcome: { knowledge: +1, note: "He talks. He doesn't thank you. He doesn't need to." } },
      { label: "Leave him to it. He doesn't want company.", outcome: { note: "He nods at you on the way out. Something is acknowledged." } },
    ]
  },
  {
    id: 'colleague_james_book',
    category: 'COLLEAGUE',
    characters: ['james'],
    trigger: { always: true, weight: 0.2 },
    text: "James drops a hardback on your desk. No note. It's a 1980s book on commodity cycles. The spine is cracked from being read repeatedly.",
    choices: [
      { label: "Read it cover to cover this week.", outcome: { knowledge: +2, energy: -5, note: "You return it Friday. He says: 'Page 142. Read that one again.'" } },
      { label: "Skim it. Return it next week.", outcome: { note: "He notices. He says nothing. The book disappears from his desk for someone else." } },
    ]
  },
  {
    id: 'colleague_kevin_lunch',
    category: 'COLLEAGUE',
    characters: ['kevin'],
    trigger: { always: true, weight: 0.16, minDay: 20 },
    text: "Kevin invites you for a quiet lunch. No agenda mentioned. He picks the small Italian round the corner — the one without the white tablecloth.",
    choices: [
      { label: "Go. Listen more than you talk.", outcome: { knowledge: +1, note: "Halfway through, he asks where you see yourself in three years. You answer carefully." } },
      { label: "Plead a deadline. Reschedule.", outcome: { note: "He nods. The reschedule never quite materialises." } },
    ]
  },
  {
    id: 'colleague_grad_pitch',
    category: 'COLLEAGUE',
    trigger: { always: true, weight: 0.2, minDay: 25 },
    text: "A graduate has cornered you in the kitchen. He has a pitch on lithium. He's been working it for a month on his own time.",
    choices: [
      { label: "Hear him out properly.", outcome: { knowledge: +1, note: "The pitch is half-formed but the instincts are good. You ask him to write it up." } },
      { label: "Tell him to send it as a one-pager.", outcome: { note: "He sends it the same day. It's better than expected." } },
      { label: "Politely deflect. Lithium isn't your book.", outcome: { note: "He thanks you and goes to find someone else. James, probably." } },
    ]
  },
  {
    id: 'client_handover',
    category: 'CLIENT',
    trigger: { always: true, weight: 0.2, minDay: 18 },
    text: "A long-standing client is being moved off your coverage to another desk. He calls personally to say goodbye. He sounds reluctant.",
    choices: [
      { label: "Stay warm. Tell him to call you anytime.", outcome: { note: "He does, six weeks later. Off the record. Useful colour." } },
      { label: "Be professional. Wish him well.", outcome: { note: "Clean handover. The new coverage struggles for two months." } },
    ]
  },
  {
    id: 'client_strange_email',
    category: 'CLIENT',
    trigger: { always: true, weight: 0.18, minDay: 30 },
    text: "A client emails at 11pm with a single line: 'Should I be worried about gold here?' No context. He's not normally this terse.",
    choices: [
      { label: "Reply that night with a measured view.", outcome: { knowledge: +1, note: "He replies 'thanks'. Trades cleanly the next morning." } },
      { label: "Reply in the morning. Don't engage at 11pm.", outcome: { note: "By morning he's already moved. Your email lands in a different mood." } },
    ]
  },
  {
    id: 'client_referral_request',
    category: 'CLIENT',
    trigger: { always: true, weight: 0.18, minDay: 25 },
    text: "A client asks if you can introduce him to your firm's structured products desk. He wants something exotic. You don't trust the desk in question.",
    choices: [
      { label: "Make the introduction. Step back.", outcome: { note: "They build him something. He calls you a year later, unhappy." } },
      { label: "Introduce him with a quiet warning to read the small print.", outcome: { knowledge: +1, note: "He thanks you. The structured desk is mildly annoyed." } },
      { label: "Decline. Keep him on vanilla.", outcome: { note: "He's surprised. Then grateful, eventually." } },
    ]
  },
  {
    id: 'client_holiday_call',
    category: 'CLIENT',
    trigger: { always: true, weight: 0.16, minDay: 30 },
    text: "It's the day before your holiday. A client calls with a complicated rebalancing question. It needs an hour of work and a written response.",
    choices: [
      { label: "Stay late. Send it tonight.", outcome: { energy: -15, note: "He replies at 7am: 'Thanks. Have a good break.' He means it." } },
      { label: "Send a one-line holding reply. Handle Monday.", outcome: { note: "He calls Marcus Webb on Monday morning. Marcus enjoys this." } },
    ]
  },
  {
    id: 'market_brent_widens',
    category: 'MARKET',
    trigger: { commodity: 'CRUDE', movePct: 2 },
    text: "Brent-Dubai has widened sharply on a single Asian session. Nobody on the floor has a clean explanation. The spread is now at a year extreme.",
    choices: [
      { label: "Trade the spread tighter. Mean reversion.", outcome: { knowledge: +1, note: "It tightens by half overnight. Clean trade." } },
      { label: "Wait for cargoes data. Don't pre-empt.", outcome: { note: "By the time the data drops, the move has happened. You sit with it." } },
    ]
  },
  {
    id: 'market_silver_breakout',
    category: 'MARKET',
    trigger: { commodity: 'GOLD', movePct: 2 },
    text: "Silver is breaking out while gold is flat. The ratio is moving fast. The desk's silver guy is in a meeting and has not seen the screen.",
    choices: [
      { label: "Cover his book. Take the trade in his name.", outcome: { note: "He returns, sees the position, nods. He owes you a real favour now." } },
      { label: "Send him a text. Stay flat.", outcome: { note: "He gets out of the meeting in twelve minutes. He catches half the move." } },
    ]
  },
  {
    id: 'market_quiet_friday',
    category: 'MARKET',
    trigger: { always: true, weight: 0.16, dayOfWeek: 4 },
    text: "It's Friday afternoon. Vol is dead. The desk is half-watching the football scores. Your book is comfortably positioned for the weekend.",
    choices: [
      { label: "Reduce risk. Friday afternoons surprise you.", outcome: { note: "Sunday session is quiet. Monday opens flat. You sleep through Saturday." } },
      { label: "Hold positioning. Conviction is the same as Tuesday.", outcome: { note: "Asia opens with a small gap your way. Free money." } },
    ]
  },
  {
    id: 'personal_dentist',
    category: 'PERSONAL',
    trigger: { always: true, weight: 0.14 },
    text: "Your dentist appointment is at 2pm. You've cancelled it twice already. The receptionist has been polite about it but you know the score.",
    choices: [
      { label: "Go. Eat the lost hour.", outcome: { energy: -5, note: "Clean bill of health. You return for the European close, slightly numb." } },
      { label: "Cancel again. Reschedule properly.", outcome: { energy: -3, note: "You pick a date in three weeks. You will probably cancel that too." } },
    ]
  },
  {
    id: 'personal_neighbour_complaint',
    category: 'PERSONAL',
    trigger: { always: true, weight: 0.14 },
    text: "A neighbour has slipped a note through your door about your alarm going off at 6am too often. The note is handwritten and very polite.",
    choices: [
      { label: "Knock on the door. Apologise in person.", outcome: { energy: +5, note: "She makes you tea. You leave with a bag of homemade biscuits." } },
      { label: "Slip a note back. Apologise in writing.", outcome: { note: "You exchange three notes. It is somehow more formal than necessary." } },
    ]
  },
  {
    id: 'personal_friend_visiting',
    category: 'PERSONAL',
    trigger: { always: true, weight: 0.16, minDay: 14 },
    text: "An old friend is in town for two nights. He asks if you're free Wednesday. You have an early Thursday meeting that you can't move.",
    choices: [
      { label: "Go. Stop after one drink.", outcome: { energy: -5, note: "You leave at 10pm. He understands. The Thursday meeting goes well." } },
      { label: "Cancel. Send your apologies.", outcome: { note: "You text him at the weekend. He's already flown out." } },
      { label: "Move the Thursday meeting. He's only here twice a year.", outcome: { knowledge: -1, energy: +5, note: "The dinner is good. The meeting reschedule was awkward." } },
    ]
  },
  {
    id: 'personal_workout_quit',
    category: 'PERSONAL',
    trigger: { always: true, weight: 0.14, minDay: 20 },
    text: "Your trainer asks why you've cancelled four sessions in a row. He's not annoyed. He's just asking. He wants an honest answer.",
    choices: [
      { label: "Be honest. The hours are eating you.", outcome: { energy: +5, note: "He suggests 6am instead of 7am. You agree. You actually go." } },
      { label: "Make an excuse. Promise to be back.", outcome: { note: "Both of you know it's an excuse. The membership lapses by spring." } },
    ]
  },
  {
    id: 'personal_anniversary_forgot',
    category: 'PERSONAL',
    trigger: { always: true, weight: 0.12, minDay: 25 },
    text: "Your partner's anniversary text has been sitting unanswered on your phone for forty minutes. You only just noticed.",
    choices: [
      { label: "Reply now with something thoughtful.", outcome: { energy: -3, note: "She replies with a single heart emoji. You're forgiven, mostly." } },
      { label: "Phone, don't text. Apologise live.", outcome: { energy: -5, note: "Two minute call. She laughs. The evening recovers." } },
    ]
  },

  {
    id: 'family_calls',
    category: 'PERSONAL',
    trigger: { always: true, weight: 0.18, minDay: 10 },
    text: "Your sister calls at 2:30pm. You let it go to voicemail. She calls again at 3:15pm. Nothing is wrong — she just wants to talk. Markets are mid-session. The cursor blinks on your open position.",
    choices: [
      {
        label: "Step out and call her back. It'll take ten minutes.",
        outcome: { energy: +5, note: "It takes twenty-five minutes. It's fine. The desk held." }
      },
      {
        label: "Text her: 'In the middle of something, call tonight.'",
        outcome: { note: "She replies 'ok' with a period after it. You call at 8pm. It's fine." }
      },
    ]
  },

  // ─────────────────────────────────────────────
  // ERA — PEAK OIL (2005–08 vibe). Crude is the protagonist.
  // ─────────────────────────────────────────────

  {
    id: 'era_po_opec_walkout',
    category: 'MARKET',
    eraTags: ['peak_oil'],
    trigger: { always: true, weight: 0.35 },
    text: "Bloomberg flashes red: an OPEC minister has walked out of the Vienna meeting. Your screen shows crude up $2 in two minutes. The desk is shouting.",
    choices: [
      { label: "Bid crude. The walkout = no deal = supply tight.", outcome: { decision: +2, knowledge: +1, note: "You front-run the headlines by ninety seconds. The crowd catches up." } },
      { label: "Fade it. Walkouts are theatre. They always come back to the table.", outcome: { risk: +2, note: "Crude rips another $3 before settling. You watch the screen with no exposure." } },
      { label: "Hedge in product cracks instead.", outcome: { knowledge: +2, note: "You spread WTI vs gasoline. Smaller win, smaller risk." } },
    ]
  },
  {
    id: 'era_po_iran_centrifuge',
    category: 'MARKET',
    eraTags: ['peak_oil'],
    trigger: { always: true, weight: 0.25 },
    text: "Reuters: 'Iran resumes uranium enrichment at Natanz.' The geopolitical risk premium on crude jumps in front of you. Hormuz is on every analyst's lips.",
    choices: [
      { label: "Long Brent. War premium has further to run.", outcome: { risk: +2, decision: +1, note: "You add risk. Crude grinds higher for a week." } },
      { label: "Skip. Pricing geopolitics is a coin flip.", outcome: { note: "Crude does grind. You feel mildly stupid but disciplined." } },
    ]
  },
  {
    id: 'era_po_hubbert_panel',
    category: 'MARKET',
    eraTags: ['peak_oil'],
    trigger: { always: true, weight: 0.2 },
    text: "A peak-oil panel on CNBC has the desk arguing. 'We're past it,' says one analyst. 'IEA discovery numbers don't lie.' The MD asks what you think.",
    choices: [
      { label: "Agree. Long-dated crude is the trade of the decade.", outcome: { knowledge: +2, note: "MD nods slowly. 'Build me a thesis paper by Friday.'" } },
      { label: "Disagree. Shale, deepwater, oil sands — supply will come.", outcome: { knowledge: +2, decision: +1, note: "MD raises an eyebrow. 'Bold. Defend it next week.'" } },
    ]
  },
  {
    id: 'era_po_russia_gas_off',
    category: 'MARKET',
    eraTags: ['peak_oil'],
    trigger: { always: true, weight: 0.22 },
    text: "Gazprom has cut gas flows to Europe via Ukraine. Again. TTF is gapping on the open. Your inbox has three urgent client emails before 8am.",
    choices: [
      { label: "Long European gas. This isn't resolving today.", outcome: { decision: +2, note: "TTF runs another 12% by lunch. You ride it." } },
      { label: "Long crude on substitution demand.", outcome: { knowledge: +1, note: "Crude moves less than gas — but you win cleanly without being late." } },
    ]
  },
  {
    id: 'era_po_aramco_ipo',
    category: 'MARKET',
    eraTags: ['peak_oil'],
    trigger: { always: true, weight: 0.18 },
    text: "Whispers that Aramco is preparing a partial listing. Saudi insiders are signalling they want a stable, high oil price into the float. The desk is reading the same tea leaves.",
    choices: [
      { label: "Stay long. The Saudis have a price floor for you.", outcome: { decision: +1, note: "OPEC dovish at the next meeting. You ride it." } },
      { label: "Take profit. Rumours like this leak for a reason.", outcome: { note: "You book a tidy win and avoid a three-day drift lower." } },
    ]
  },
  {
    id: 'era_po_chinese_demand',
    category: 'MARKET',
    eraTags: ['peak_oil'],
    trigger: { always: true, weight: 0.2 },
    text: "China's monthly crude imports printed +18% year-on-year. The 'Chinese demand' thesis is the only thesis. Strategists are pencilling in $150 Brent.",
    choices: [
      { label: "Long crude. Add to the trade.", outcome: { risk: +2, note: "You add. Inventories matter less than the narrative for now." } },
      { label: "Long copper instead — same story, less crowded.", outcome: { knowledge: +2, decision: +1, note: "Copper outperforms crude that month. You look clever." } },
    ]
  },

  // ─────────────────────────────────────────────
  // ERA — GREEN TRANSITION (2030s vibe). Metals + transition.
  // ─────────────────────────────────────────────

  {
    id: 'era_gt_eu_ice_ban',
    category: 'MARKET',
    eraTags: ['green_transition'],
    trigger: { always: true, weight: 0.3 },
    text: "European Commission confirms a 2032 ICE ban with no carve-outs. The copper curve dislocates: long-dated contracts are bid relentlessly. Crude is offered.",
    choices: [
      { label: "Long copper. The structural deficit is in.", outcome: { decision: +2, knowledge: +1, note: "Copper rallies 6% over the week." } },
      { label: "Short crude. Demand destruction is structural now.", outcome: { risk: +2, note: "Crude drifts lower. You ride a slow grinder." } },
      { label: "Long lithium proxies via mining names. (Not your book, technically.)", outcome: { knowledge: +1, note: "You make a list. MD doesn't approve a sleeve. Yet." } },
    ]
  },
  {
    id: 'era_gt_carbon_squeeze',
    category: 'MARKET',
    eraTags: ['green_transition'],
    trigger: { always: true, weight: 0.25 },
    text: "EU ETS allowances rip €15/tonne in two sessions. A carbon trader on the next desk is having the best week of her career. She offers you a sandwich and a thesis.",
    choices: [
      { label: "Eat the sandwich. Listen. Take a small position via gas (gas-coal switch).", outcome: { knowledge: +2, decision: +1, note: "Gas catches the bid as utilities switch out of coal. You win on the second-order trade." } },
      { label: "Decline. Stay in your lane.", outcome: { note: "You stay flat. You also stay sane." } },
    ]
  },
  {
    id: 'era_gt_grid_scandal',
    category: 'MARKET',
    eraTags: ['green_transition'],
    trigger: { always: true, weight: 0.2 },
    text: "A major US grid operator is forced to admit copper procurement is two years behind plan. Wall Street picks up the story. Copper specialists are gleeful.",
    choices: [
      { label: "Long copper outright. The squeeze story has legs.", outcome: { risk: +2, decision: +1, note: "Front-month copper rallies hard." } },
      { label: "Long the curve, short spot — the catch-up will be lumpy.", outcome: { knowledge: +2, note: "You sit through chop and book a clean spread win." } },
    ]
  },
  {
    id: 'era_gt_indonesia_nickel_ban',
    category: 'MARKET',
    eraTags: ['green_transition'],
    trigger: { always: true, weight: 0.22 },
    text: "Indonesia announces a sweeping ban on raw battery-metal exports. Chinese cathode makers are panicking. The desk debates substitution chains for an hour.",
    choices: [
      { label: "Long copper on substitution demand.", outcome: { knowledge: +1, note: "It plays out. Not huge, but clean." } },
      { label: "Wait. Substitution stories take months to settle.", outcome: { knowledge: +1, note: "Patience is undervalued in this market." } },
    ]
  },
  {
    id: 'era_gt_oil_major_writedown',
    category: 'MARKET',
    eraTags: ['green_transition'],
    trigger: { always: true, weight: 0.18 },
    text: "BP and Shell both write down upstream reserves overnight. Crude is offered into the open. Energy specialists are talking about 'managed decline' without irony.",
    choices: [
      { label: "Short crude. The bid has structurally weakened.", outcome: { decision: +2, note: "Crude grinds lower. You ride a clean short." } },
      { label: "Long gold. Macro pivot moments lift haven assets.", outcome: { knowledge: +1, note: "Gold drifts up modestly. You win small." } },
    ]
  },
  {
    id: 'era_gt_china_copper_strategic',
    category: 'MARKET',
    eraTags: ['green_transition'],
    trigger: { always: true, weight: 0.2 },
    text: "Chinese state media run a piece on 'copper as a strategic mineral.' Shanghai inventories drop 18% in a week. State-linked buyers are visible at every auction.",
    choices: [
      { label: "Long copper. State buying is a tide, not a wave.", outcome: { risk: +2, decision: +1, note: "Copper rallies and holds the bid." } },
      { label: "Long copper miners (via correlated proxies if any).", outcome: { knowledge: +1, note: "You note the trade. Your book stays in commods. Disciplined." } },
    ]
  },

  // ─────────────────────────────────────────────
  // ERA — INFLATION SHOCK (2022–24 vibe). Gold + agri + bonds.
  // ─────────────────────────────────────────────

  {
    id: 'era_is_cpi_print',
    category: 'MARKET',
    eraTags: ['inflation_shock'],
    trigger: { always: true, weight: 0.32 },
    text: "Core CPI prints 9.1% — well above consensus. The bond market is in chaos. Gold spikes $40 in the first hour. The MD is on three calls at once.",
    choices: [
      { label: "Long gold. Real rates are pinned negative.", outcome: { decision: +2, knowledge: +1, note: "Gold finishes up $80. You catch most of it." } },
      { label: "Long wheat. Inflation broadens. Food prices follow.", outcome: { decision: +1, note: "Wheat rallies 3% on the day. Solid." } },
      { label: "Short bonds (in spirit — you note the macro view for the brief).", outcome: { knowledge: +2, note: "You don't trade bonds. But the desk pulls you in to the morning call." } },
    ]
  },
  {
    id: 'era_is_emergency_hike',
    category: 'MARKET',
    eraTags: ['inflation_shock'],
    trigger: { always: true, weight: 0.22 },
    text: "Surprise 100bp emergency hike. Markets are in disarray. Risk assets are puking. Gold initially drops on dollar strength, then catches a haven bid.",
    choices: [
      { label: "Buy the gold dip. The haven bid is the second move.", outcome: { risk: +2, decision: +1, note: "You catch the reversal cleanly. Best trade of the month." } },
      { label: "Wait for the dust. Avoid the chop.", outcome: { note: "You miss the move. Capital preserved." } },
    ]
  },
  {
    id: 'era_is_food_riots',
    category: 'MARKET',
    eraTags: ['inflation_shock'],
    trigger: { always: true, weight: 0.18 },
    text: "Food-price protests across three emerging markets. Wheat futures are limit-up. The FAO publishes a gloomy outlook. Your inbox has a client asking 'how short can we get bonds.'",
    choices: [
      { label: "Long wheat. The story will run.", outcome: { decision: +2, note: "Wheat closes another limit-up. You ride two days." } },
      { label: "Long gold on the broader inflation read.", outcome: { knowledge: +1, note: "Gold catches a bid as the inflation story broadens." } },
    ]
  },
  {
    id: 'era_is_currency_collapse',
    category: 'MARKET',
    eraTags: ['inflation_shock'],
    trigger: { always: true, weight: 0.2 },
    text: "Turkish lira collapses 12% in a single session. EM contagion fears spike. Gold rips on safe-haven flows. The MD asks if you have any EM exposure.",
    choices: [
      { label: "Long gold. EM dollar haven flows are the cleanest trade.", outcome: { decision: +2, note: "Gold rallies $30. You catch it." } },
      { label: "Stand aside. Currency crises move fast.", outcome: { note: "It moved fast. You stayed safe." } },
    ]
  },
  {
    id: 'era_is_real_yield_test',
    category: 'MARKET',
    eraTags: ['inflation_shock'],
    trigger: { always: true, weight: 0.22 },
    text: "Strategist note: 'Real yields are about to invert again.' The desk argues for an hour over what 'real yield' even means in a 9% CPI world. MD wants your read.",
    choices: [
      { label: "Long gold. Real yields stay deeply negative for a year.", outcome: { knowledge: +2, decision: +1, note: "MD nods. The desk listens." } },
      { label: "Short gold. Nominal yields catch up faster than CPI rolls.", outcome: { knowledge: +2, risk: +2, note: "Contrarian call. Marked as 'spirited' on the next 360." } },
    ]
  },
  {
    id: 'era_is_central_bank_gold',
    category: 'MARKET',
    eraTags: ['inflation_shock'],
    trigger: { always: true, weight: 0.2 },
    text: "World Gold Council prints: central bank buying hits a 55-year high. The PBoC is everywhere. Gold breaks technical resistance and runs through stops.",
    choices: [
      { label: "Long gold. The structural bid is real.", outcome: { decision: +2, note: "Gold rips. You add at every dip." } },
      { label: "Fade it. The CB story is fully priced.", outcome: { risk: +2, note: "Gold keeps going. You take a small loss. Lesson noted." } },
    ]
  },

  // ─────────────────────────────────────────────
  // TRACK — BANK (the default ladder)
  // ─────────────────────────────────────────────

  {
    id: 'track_bank_md_year_end',
    category: 'COLLEAGUE',
    trackTags: ['bank'],
    characters: ['kevin'],
    trigger: { always: true, weight: 0.25, minDay: 400 },
    text: "Kevin pulls you aside before year-end review. 'I'm putting you up for VP next cycle. The committee will ask you three questions. I need to know your answers now.'",
    choices: [
      { label: "Walk him through the three trades you're most proud of.", outcome: { knowledge: +2, note: "He nods. 'Lead with the copper one. The committee likes a clear thesis.'" } },
      { label: "Ask him what the committee actually cares about.", outcome: { knowledge: +1, decision: +1, note: "He smiles. 'Discretion, judgement, sizing. In that order. Don't lecture.'" } },
    ]
  },
  {
    id: 'track_bank_committee',
    category: 'COLLEAGUE',
    trackTags: ['bank'],
    trigger: { always: true, weight: 0.22, minDay: 420 },
    text: "Three committee members shadow your morning calls for a week. They take notes. They don't say anything. One of them keeps eating your biscuits.",
    choices: [
      { label: "Trade exactly as you would on any normal day.", outcome: { decision: +2, note: "Wednesday's call lands. Two of them nod at the same time. Promotion paperwork starts on Friday." } },
      { label: "Show off slightly. Talk through every move out loud.", outcome: { knowledge: -1, note: "The biscuit-eater frowns once. He doesn't write anything down. That's worse." } },
    ]
  },
  {
    id: 'track_bank_client_lunch_VIP',
    category: 'CLIENT',
    trackTags: ['bank'],
    trigger: { always: true, weight: 0.2, minDay: 380 },
    text: "Wealth-management refers a sovereign-fund client to you. He has a chief of staff, a security detail, and forty minutes. The lunch is at a Mayfair club where you can't wear trainers.",
    choices: [
      { label: "Pitch your strongest commodity view. Crisp, three slides.", outcome: { knowledge: +1, decision: +1, note: "He nods through it. Mandate awarded the following Monday. The Mayfair club bills you for two coffees." } },
      { label: "Ask him about his portfolio first. Then position.", outcome: { knowledge: +2, note: "Forty minutes becomes seventy. The chief of staff cancels his next meeting. You build trust." } },
    ]
  },

  // ─────────────────────────────────────────────
  // TRACK — HEDGE FUND (smaller team, bigger risk caps, LP letters)
  // ─────────────────────────────────────────────

  {
    id: 'track_hf_lp_letter',
    category: 'PERSONAL',
    trackTags: ['hedge_fund'],
    trigger: { always: true, weight: 0.32 },
    text: "Quarter-end. The LP letter is due Wednesday. Twelve pages. You're staring at the screen and the first paragraph won't write itself. The drawdown is real.",
    choices: [
      { label: "Be honest. Show the trades, own the drawdown.", outcome: { knowledge: +2, decision: +1, note: "Two of three LPs write back to thank you for the candour. The third is silent. That's normal." } },
      { label: "Lean on the recovery narrative. Forward-looking, optimistic.", outcome: { knowledge: -1, note: "One LP requests a call. He's polite. He's also asking the questions you didn't answer." } },
    ]
  },
  {
    id: 'track_hf_founder_chat',
    category: 'COLLEAGUE',
    trackTags: ['hedge_fund'],
    trigger: { always: true, weight: 0.28 },
    text: "The Founder sits down at your desk uninvited. He's not angry. He's almost meditative. 'Walk me through your sizing on the copper trade. Slowly.'",
    choices: [
      { label: "Take him through it bar by bar.", outcome: { knowledge: +2, decision: +1, note: "He listens for twelve minutes. He says: 'Right.' He gets up. That was the conversation." } },
      { label: "Defend the trade. It's working.", outcome: { knowledge: -1, note: "'I didn't ask if it was working. I asked about sizing.' He walks away. You sit with that." } },
      { label: "Admit the sizing was wrong. Smaller next time.", outcome: { decision: +2, note: "He nods once. 'Good. That's the lesson.' He doesn't say it again." } },
    ]
  },
  {
    id: 'track_hf_drawdown_call',
    category: 'PERSONAL',
    trackTags: ['hedge_fund'],
    trigger: { always: true, weight: 0.25, minDay: 30 },
    text: "Fund down 9% on the month. The risk PM emails: 'Need to talk about your sleeve before market open tomorrow.' The email is six lines and one of them is in bold.",
    choices: [
      { label: "Pre-empt — propose cutting risk yourself overnight.", outcome: { decision: +2, knowledge: +1, note: "She agrees on the call. You keep the sleeve. The fund stops bleeding." } },
      { label: "Defend the book. The thesis is intact.", outcome: { risk: +2, note: "She halves your sleeve anyway. You spend a week trading around her cuts." } },
    ]
  },
  {
    id: 'track_hf_no_md',
    category: 'DESK LIFE',
    trackTags: ['hedge_fund'],
    trigger: { always: true, weight: 0.2 },
    text: "It's 11am on a Tuesday and you realise — nobody has asked you what you're doing in three weeks. No MD, no committee, no morning brief. Just you, the screen, and the PnL.",
    choices: [
      { label: "Lean into the autonomy. Run the sleeve harder.", outcome: { decision: +1, note: "You add risk. The PnL responds. So does the heart rate." } },
      { label: "Build your own discipline — daily journal, weekly review.", outcome: { knowledge: +2, note: "The journal becomes the thing that keeps you honest. You'll show it to nobody. You'll write it every day." } },
    ]
  },

  // ─────────────────────────────────────────────
  // ERA — SANCTIONS WORLD (Russia / Iran / Venezuela analogues, payment rails)
  // ─────────────────────────────────────────────

  {
    id: 'era_sw_secondary_sanctions',
    category: 'MARKET',
    eraTags: ['sanctions_world'],
    trigger: { always: true, weight: 0.32 },
    text: "OFAC adds three more entities to the SDN list before the European open. Two of them are paper-only trading houses your firm cleared transactions through last year. Compliance is in the room before 7:30am.",
    choices: [
      { label: "Long crude. Supply will get squeezed.", outcome: { decision: +2, knowledge: +1, note: "Brent rips $3. You catch most of it before the compliance call ends." } },
      { label: "Flat everything. Wait for the legal read.", outcome: { decision: +1, note: "You're flat by 9am. Brent runs. Compliance thanks you for the discipline. Kevin doesn't." } },
      { label: "Long gold. Sanction shocks lift haven assets.", outcome: { knowledge: +1, note: "Gold pops $20. Smaller, cleaner. You take the win." } },
    ]
  },
  {
    id: 'era_sw_payment_rails',
    category: 'MARKET',
    eraTags: ['sanctions_world'],
    trigger: { always: true, weight: 0.25 },
    text: "A correspondent bank in Singapore freezes a $40m oil cargo payment overnight. The cargo is mid-transit. Your client is on the line at 6am. He's not panicking, which is somehow worse.",
    choices: [
      { label: "Route through a UAE intermediary. Higher fee, faster clearance.", outcome: { knowledge: +2, risk: +1, note: "The wire clears in 36 hours. The fee is 80bp. The client says thank you. Compliance asks questions for a month." } },
      { label: "Let it sit. Wait for the official clarification.", outcome: { decision: +1, note: "Three days. The bank releases the payment. The client never quite trusts the rails again." } },
    ]
  },
  {
    id: 'era_sw_grain_corridor',
    category: 'MARKET',
    eraTags: ['sanctions_world'],
    trigger: { always: true, weight: 0.25 },
    text: "Black Sea grain corridor talks break down for the fourth time this quarter. Wheat is up 3% in the overnight session. The UN press conference is in 90 minutes.",
    choices: [
      { label: "Long wheat. Risk premium has further to run.", outcome: { decision: +2, note: "Wheat closes another 2% higher. You ride it." } },
      { label: "Sell the fact when talks resume — they always do, eventually.", outcome: { knowledge: +2, note: "Talks resume eight days later. Wheat gives back the premium. You're short into it. Clean." } },
    ]
  },
  {
    id: 'era_sw_iran_release',
    category: 'MARKET',
    eraTags: ['sanctions_world'],
    trigger: { always: true, weight: 0.2 },
    text: "Whispers: a prisoner-swap is unlocking $6bn of frozen Iranian funds. Crude is offered. The desk is split — is this 'real' or theatre?",
    choices: [
      { label: "Short crude. The barrels will follow the money.", outcome: { decision: +2, risk: +1, note: "Brent drops $4 over the week. You ride a clean short." } },
      { label: "Stand aside. Geopolitical reversals are bidirectional.", outcome: { knowledge: +1, note: "It moves. You don't. Capital preserved." } },
    ]
  },
  {
    id: 'era_sw_secondary_compliance',
    category: 'CLIENT',
    eraTags: ['sanctions_world'],
    trigger: { always: true, weight: 0.2, minDay: 15 },
    text: "A long-standing client wants to onboard a new beneficial-owner structure. The structure is technically clean. It is also Cypriot, Russian-fronted, and 'flexible'. Compliance hasn't seen it yet.",
    choices: [
      { label: "Walk it through compliance first. Slow path.", outcome: { decision: +2, note: "Two weeks. Compliance kicks it back. You keep your name off the file." } },
      { label: "Soft-onboard. Trade small while compliance reviews.", outcome: { risk: +3, note: "Six months later, your name is on a list you didn't know existed." } },
    ]
  },
  {
    id: 'era_sw_gold_smuggling',
    category: 'MARKET',
    eraTags: ['sanctions_world'],
    trigger: { always: true, weight: 0.22 },
    text: "Reuters investigation: 11 tonnes of sanctioned gold has been re-refined through a UAE node and is now in the LBMA-approved stream. The price doesn't move. The story is everywhere.",
    choices: [
      { label: "Long gold. Trust premium widens for verified bars.", outcome: { knowledge: +2, note: "Premium widens 30bp over two weeks. Quiet, clean trade." } },
      { label: "Stay flat. This is a slow-burn legal story.", outcome: { decision: +1, note: "You sit it out. Six months later there's a court case. You read about it on the train." } },
    ]
  },
  {
    id: 'era_sw_venezuela_chevron',
    category: 'MARKET',
    eraTags: ['sanctions_world'],
    trigger: { always: true, weight: 0.18 },
    text: "Treasury renews a narrow license letting one US major produce in Venezuela for another six months. The barrels start moving. Heavy-sour spreads tighten on the wires.",
    choices: [
      { label: "Trade the heavy-light spread tighter.", outcome: { knowledge: +2, decision: +1, note: "Spread compresses 60c over two weeks. You book it cleanly." } },
      { label: "Stay flat — license could be revoked next quarter.", outcome: { decision: +1, note: "It isn't revoked. The spread holds. You sit it out and watch." } },
    ]
  },

  // ─────────────────────────────────────────────
  // ERA — SOFT COMMODITIES (weather is the boss, WASDE/El Niño)
  // ─────────────────────────────────────────────

  {
    id: 'era_sc_wasde_print',
    category: 'MARKET',
    eraTags: ['soft_commodities'],
    trigger: { always: true, weight: 0.35 },
    text: "USDA WASDE drops at 12pm Eastern. Corn ending stocks are 200m bu below consensus. Wheat is up the limit in two minutes. The room is shouting. The ag specialist hasn't blinked in fifteen seconds.",
    choices: [
      { label: "Long wheat. The carry-out number is the whole story.", outcome: { decision: +2, knowledge: +1, note: "Wheat closes limit-up. You're holding into Friday." } },
      { label: "Long corn instead — the original signal.", outcome: { decision: +2, note: "Corn rallies harder. Cleaner trade." } },
      { label: "Fade the move — WASDE often gets revised next month.", outcome: { risk: +2, note: "It doesn't get revised. You take a small loss and re-read the methodology document." } },
    ]
  },
  {
    id: 'era_sc_el_nino',
    category: 'MARKET',
    eraTags: ['soft_commodities'],
    trigger: { always: true, weight: 0.28 },
    text: "NOAA upgrades the El Niño forecast to 'strong'. The desk's weather model now expects Brazilian coffee output 15% below trend. Coffee futures are gapping.",
    choices: [
      { label: "Long coffee. The supply hit is a six-month story.", outcome: { decision: +2, note: "Coffee rallies 18% over the quarter. You ride the trend." } },
      { label: "Long sugar — Brazil is the marginal exporter there too.", outcome: { knowledge: +2, note: "Sugar runs 12%. Clean, less crowded trade." } },
    ]
  },
  {
    id: 'era_sc_drought_aussie',
    category: 'MARKET',
    eraTags: ['soft_commodities'],
    trigger: { always: true, weight: 0.22 },
    text: "Australian Bureau of Meteorology declares drought across the eastern wheat belt. ABARES production forecast is being revised down for the third time. The desk's wheat analyst is in three Zoom calls before lunch.",
    choices: [
      { label: "Long wheat. Aussie supply matters more than people think.", outcome: { decision: +2, note: "Wheat rallies into the export window. You ride the trend." } },
      { label: "Trade the spread — Aussie wheat vs US wheat.", outcome: { knowledge: +2, note: "The spread widens 40c. Cleaner, less crowded." } },
    ]
  },
  {
    id: 'era_sc_cocoa_squeeze',
    category: 'MARKET',
    eraTags: ['soft_commodities'],
    trigger: { always: true, weight: 0.25 },
    text: "Ghanaian cocoa exports halved year-on-year. Côte d'Ivoire is rationing. The London cocoa contract is trading at numbers nobody on the desk has seen in their career. The chocolatier sector is in panic.",
    choices: [
      { label: "Long cocoa. The squeeze has further to run.", outcome: { decision: +2, risk: +1, note: "Cocoa adds another 30% over the quarter. You ride a once-in-a-decade move." } },
      { label: "Take profit — parabolic moves end badly.", outcome: { decision: +1, knowledge: +1, note: "It runs another 20% before halving. Your exit was early but disciplined." } },
    ]
  },
  {
    id: 'era_sc_planting_intentions',
    category: 'MARKET',
    eraTags: ['soft_commodities'],
    trigger: { always: true, weight: 0.2 },
    text: "USDA Prospective Plantings report: corn acres surprise the market by +3m. Soy is offered. Wheat is offered. Anything that competes with corn is moving against you.",
    choices: [
      { label: "Short corn. Supply expansion is real.", outcome: { decision: +2, note: "Corn drifts lower into the planting window. You ride it." } },
      { label: "Long the corn-soy spread — soy will catch a bid eventually.", outcome: { knowledge: +2, note: "Spread tightens 15c. Clean trade, less directional risk." } },
    ]
  },
  {
    id: 'era_sc_coffee_frost',
    category: 'MARKET',
    eraTags: ['soft_commodities'],
    trigger: { always: true, weight: 0.22 },
    text: "Frost in southern Brazilian coffee belt overnight. Photos from Minas Gerais are circulating on trader WhatsApp groups. The damage looks real. Arabica is up 8% before London open.",
    choices: [
      { label: "Long coffee. Frost damage takes years to recover.", outcome: { decision: +2, note: "Coffee rallies another 12% as the damage estimates firm up." } },
      { label: "Take profit early — frost panics often unwind.", outcome: { knowledge: +1, note: "It does partially unwind. Your exit was OK. Not great. Not bad." } },
    ]
  },

  // ─────────────────────────────────────────────
  // ERA — 2008 REPLAY (financial-system contagion, commodity crash)
  // ─────────────────────────────────────────────

  {
    id: 'era_2008_lehman_moment',
    category: 'MARKET',
    eraTags: ['replay_2008'],
    trigger: { always: true, weight: 0.32 },
    text: "A tier-1 European bank misses interbank funding overnight. The CDS chart is vertical. The morning brief opens with 'systemic risk' and the MD's voice is half an octave lower than yesterday.",
    choices: [
      { label: "Long gold. Counter-party risk is real haven demand.", outcome: { decision: +2, knowledge: +1, note: "Gold pops $40 in the session. You're early but right." } },
      { label: "Short crude. Demand crashes follow funding crises.", outcome: { decision: +2, risk: +1, note: "Crude drops 9% by Friday. Your short is the trade of the month." } },
      { label: "Cut everything. Capital preservation.", outcome: { decision: +1, note: "You go flat. The drawdown that hits the desk over the next week is not yours." } },
    ]
  },
  {
    id: 'era_2008_copper_crash',
    category: 'MARKET',
    eraTags: ['replay_2008'],
    trigger: { always: true, weight: 0.28 },
    text: "Copper is down 9% on the day. Chinese hot-rolled steel orders have evaporated. The base-metals analyst is methodically lowering every forecast in his book.",
    choices: [
      { label: "Short copper. The cycle is breaking.", outcome: { decision: +2, note: "Copper closes another 6% lower the next session. You ride a clean down-cycle short." } },
      { label: "Buy the dip — physical demand always comes back.", outcome: { risk: +3, note: "It doesn't, not for six months. Your dip-buy is underwater by 18%." } },
    ]
  },
  {
    id: 'era_2008_dollar_funding',
    category: 'MARKET',
    eraTags: ['replay_2008'],
    trigger: { always: true, weight: 0.25 },
    text: "FX cross-currency basis swaps are at extremes not seen since the last crisis. EM central banks are scrambling for dollar funding. Gold is bid. Crude is offered.",
    choices: [
      { label: "Long gold. Dollar dysfunction is the haven story.", outcome: { decision: +2, note: "Gold rallies $60 in the session. The dollar is bid too — confusion of crises." } },
      { label: "Short EM-sensitive commodities — copper, oil.", outcome: { knowledge: +2, decision: +1, note: "Both drop 4%+. You ride the macro break cleanly." } },
    ]
  },
  {
    id: 'era_2008_client_redemptions',
    category: 'CLIENT',
    eraTags: ['replay_2008'],
    trigger: { always: true, weight: 0.25, minDay: 20 },
    text: "Three clients call in the same hour. All three want to redeem. All three sound rehearsed. You have one minute to decide whether to talk them off the ledge.",
    choices: [
      { label: "Talk them through it. One at a time. Take an hour if you have to.", outcome: { decision: +2, note: "Two stay. One redeems. The two who stayed compound for another decade." } },
      { label: "Execute the redemptions immediately. Don't argue.", outcome: { knowledge: +1, note: "Clean exits. They all redeem at the bottom. You watch the market recover from the wrong side of three relationships." } },
    ]
  },
  {
    id: 'era_2008_bond_blowout',
    category: 'MARKET',
    eraTags: ['replay_2008'],
    trigger: { always: true, weight: 0.22 },
    text: "Italian and Spanish sovereign spreads blow out 200bp in two sessions. The ECB hasn't said anything. Gold is bid. Crude is offered. Wheat is — strangely — also bid.",
    choices: [
      { label: "Long gold. Sovereign credit stress is the cleanest haven trade.", outcome: { decision: +2, note: "Gold gains $50. You ride it." } },
      { label: "Long wheat — flight to staples is real.", outcome: { knowledge: +2, note: "Wheat catches a bid for three weeks. The narrative holds." } },
    ]
  },
  {
    id: 'era_2008_kevin_speech',
    category: 'COLLEAGUE',
    eraTags: ['replay_2008'],
    characters: ['kevin'],
    trigger: { always: true, weight: 0.2, minDay: 10 },
    text: "Kevin stands up on the desk Friday afternoon. 'Some of you are going to lose money in the next month. That's fine. The desk is going to lose money in the next month. What matters is whether anyone gets bankrupted. Nobody on this desk is getting bankrupted. Understood?'",
    choices: [
      { label: "Nod once. Stay sized appropriately.", outcome: { decision: +2, note: "He moves on. The instruction was the entire risk-management policy for the next quarter." } },
      { label: "Ask afterwards what 'sized appropriately' means.", outcome: { knowledge: +2, note: "He invites you to his office. Twenty minutes. You leave with a framework you'll keep for ten years." } },
    ]
  },

]

// Character avatar map — single emoji per named character for the EventCard display
export const CHARACTER_AVATARS = {
  marcus_webb: { emoji: '🦊', color: '#FC8181', label: 'Marcus Webb' },
  sarah_chen:  { emoji: '📊', color: '#63B3ED', label: 'Sarah Chen' },
  kevin:       { emoji: '💼', color: '#EEB765', label: 'Kevin (MD)' },
  james:       { emoji: '☕', color: '#68D391', label: 'James' },
}

// Category display labels and accent colors
export const CATEGORY_META = {
  'DESK LIFE': { label: 'Desk Life',    color: '#9F7AEA' },
  'COLLEAGUE': { label: 'Colleague',   color: '#63B3ED' },
  'CLIENT':    { label: 'Client',      color: '#FC8181' },
  'MARKET':    { label: 'Market',      color: '#EEB765' },
  'PERSONAL':  { label: 'Personal',    color: '#68D391' },
  'LIFE':      { label: 'Life Event',  color: '#E07A3B' },
}
