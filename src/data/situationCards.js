// Situation cards, organised by city. Each card has a title, narrative body,
// and 2-3 choices. Each choice lists its consequences up-front (stat, relationship,
// energy, and optional trade nudge).
//
// Consequences shape: {
//   stat: { returnScore?, risk?, decision?, knowledge? },
//   energy?: number,     // negative for rest, positive for effort
//   md?: number,         // relationship delta
//   log: string,         // one-line journal entry
//   flag?: { key, value },
//   intel?: { commodity, direction, strength } // narrative hint for morning brief
// }

import { commodityPoolForFirm } from './firms.js'

const card = (id, title, body, choices) => ({ id, title, body, choices })

// Universal cards — can appear in any city
export const UNIVERSAL_CARDS = [
  card('u_reflect', 'A quiet morning',
    "The desk is subdued. You have a rare hour before the open. How do you use it?",
    [
      { label: 'Review yesterday\'s trades',   effect: { stat: { decision: 2, knowledge: 3 }, energy: 3, log: 'Reviewed trade journal' } },
      { label: 'Read the overnight press',     effect: { stat: { knowledge: 4 }, energy: 2, log: 'Read overnight press' } },
      { label: 'Coffee and gossip with desk',  effect: { stat: { decision: -1 }, md: 0, energy: 0, log: 'Desk chat over coffee' } }
    ]),
  card('u_dilemma', 'An old friend calls',
    "A university friend now at a rival firm calls with a question about your positions. He's fishing.",
    [
      { label: 'Give him a generic answer', effect: { stat: { decision: 2, risk: 1 }, log: 'Politely deflected' } },
      { label: 'Trade information for a tip', effect: { stat: { decision: -5, risk: -3 }, flag: { key: 'complianceWarning', value: 1 }, log: 'Traded info — compliance risk' } },
      { label: 'Hang up', effect: { stat: { risk: 2 }, log: 'Hung up' } }
    ]),
  card('u_opportunity', 'Whispers on the floor',
    "The senior trader beside you mutters: \"Something's off in the vol surface on crude.\" She won't say more.",
    [
      { label: 'Ask her to explain', effect: { stat: { knowledge: 6, decision: 2 }, md: 0, energy: 3, log: 'Asked senior trader — learned vol skew concept' } },
      { label: 'Pretend you understood', effect: { stat: { knowledge: 0, decision: -2 }, log: 'Pretended to understand' } }
    ]),
  card('u_press', 'Front page of the FT',
    "The FT front page is leading with a macro story. Is it relevant?",
    [
      { label: 'Read it carefully',  effect: { stat: { knowledge: 4 }, energy: 2, log: 'Read FT front' } },
      { label: 'Skim the headline',  effect: { stat: { knowledge: 1 }, log: 'Skimmed FT' } }
    ]),
  card('u_promotion_watch', 'You overhear HR',
    "Two HR officers are discussing this quarter's promotion round.",
    [
      { label: 'Keep walking, stay focused',   effect: { stat: { decision: 2 }, log: 'Ignored the gossip' } },
      { label: 'Linger and listen',            effect: { stat: { decision: -1, knowledge: 2 }, log: 'Eavesdropped on HR' } }
    ]),
  card('u_compliance_memo', 'Compliance memo',
    "A compliance memo arrives flagging a pattern in your recent trades. Routine, but it requires a written response by end of day.",
    [
      { label: 'Write a clear, detailed response', effect: { stat: { decision: 3, risk: 3 }, energy: 6, log: 'Wrote compliance response' } },
      { label: 'Send a brief one-liner',            effect: { stat: { decision: -1, risk: -1 }, log: 'Sent minimal compliance reply' } }
    ]),
  card('u_rival_provokes', 'A rival makes a dig',
    "At the coffee machine, a colleague from a rival desk says: 'Saw your position on crude. Brave.' The tone is not complimentary.",
    [
      { label: 'Smile and say nothing',   effect: { stat: { decision: 3 }, log: 'Rose above the provocation' } },
      { label: 'Defend your thesis',       effect: { stat: { decision: 1, knowledge: 2 }, log: 'Debated position with rival' } },
      { label: 'Rise to it — argue back', effect: { stat: { decision: -2, risk: -1 }, log: 'Argued with rival' } }
    ]),
  card('u_mentor_question', 'The mentor poses a question',
    "Your mentor sits beside you. 'If you could only trade one commodity for the rest of your career, which one and why?'",
    [
      { label: 'Give a sharp, reasoned answer', effect: { stat: { decision: 3, knowledge: 2 }, md: 2, log: 'Impressed mentor with answer' } },
      { label: 'Hedge your answer',              effect: { stat: { decision: 0 }, md: 0, log: 'Hedged mentor question' } }
    ]),
  card('u_data_error', 'A data error in the model',
    "You spot what looks like a formula error in the desk's shared pricing model. It may have been there for weeks.",
    [
      { label: 'Flag it immediately, fix it',     effect: { stat: { decision: 4, knowledge: 3 }, md: 2, log: 'Fixed desk model error' } },
      { label: 'Fix it quietly, say nothing',      effect: { stat: { decision: 1, knowledge: 2 }, log: 'Fixed quietly — no credit taken' } },
      { label: 'Ignore — not your problem',        effect: { stat: { decision: -3 }, log: 'Ignored model error' } }
    ]),
  card('u_after_hours_call', 'A call from a client at 8pm',
    "A client calls after hours. They want an urgent view on a position before Asian markets open.",
    [
      { label: 'Take the call, give your view', effect: { stat: { decision: 2 }, md: 2, energy: 8, log: 'Took after-hours client call' } },
      { label: 'Send a brief email instead',     effect: { stat: { decision: 0 }, md: -1, log: 'Emailed instead of calling' } }
    ]),
  card('u_bad_trade_reflection', 'A loss worth thinking about',
    "Your last trade did not work. You are sitting with the P&L. The market moved against you cleanly.",
    [
      { label: 'Write up a full post-mortem', effect: { stat: { decision: 5, knowledge: 4 }, log: 'Wrote full post-mortem on loss' } },
      { label: 'Move on, forget it',           effect: { stat: { decision: -2 }, log: 'Moved on without reflecting on loss' } }
    ]),
  card('u_fed_day', 'Fed announcement today',
    "The FOMC announces today. The desk is quiet before the statement. Every screen is on.",
    [
      { label: 'Reduce risk ahead of release', effect: { stat: { risk: 4, decision: 3 }, log: 'Reduced risk pre-Fed', intel: { commodity: 'GOLD', direction: 'up', strength: 1 } } },
      { label: 'Hold and watch',               effect: { stat: { decision: 1 }, log: 'Held through Fed statement' } },
      { label: 'Add risk — high conviction',   effect: { stat: { risk: -3, decision: 2 }, log: 'Added risk pre-Fed release' } }
    ]),
  card('u_bonus_rumour', 'Bonus rumour',
    "Word is the bonus pool is smaller than last year. The desk is tense. Someone mentions a competitor firm is paying up.",
    [
      { label: 'Stay focused — performance matters', effect: { stat: { decision: 3 }, log: 'Stayed focused during bonus rumours' } },
      { label: 'Start asking questions',              effect: { stat: { decision: -1 }, md: -1, log: 'Asked about bonuses — noticed' } }
    ]),
  card('u_slow_day', 'A genuinely slow day',
    "Nothing is moving. The screens are flat. Even the senior traders look bored.",
    [
      { label: 'Use the time to build a model', effect: { stat: { knowledge: 6, decision: 2 }, energy: 8, log: 'Built model on slow day' } },
      { label: 'Read research and catch up',     effect: { stat: { knowledge: 4 }, energy: 3, log: 'Research day' } },
      { label: 'Leave early',                    effect: { stat: {}, energy: -8, log: 'Left early on slow day' } }
    ]),
  card('u_presentation', 'You are asked to present',
    "Your manager asks you to present a commodity view to the full desk on Friday.",
    [
      { label: 'Prepare thoroughly, rehearse', effect: { stat: { decision: 4, knowledge: 3 }, energy: 10, log: 'Prepared full desk presentation' } },
      { label: 'Wing it — you know this',       effect: { stat: { decision: 1, risk: -2 }, log: 'Winged the desk presentation' } }
    ])
]

// London
export const LONDON_CARDS = [
  card('l1', 'Hartwell in the doorway',
    "Hartwell appears in your doorway with a file. \"We've got a client who wants a view on gold by Friday. What are you telling them?\"",
    [
      { label: 'Bullish — real rates falling',  effect: { stat: { decision: 3, knowledge: 2 }, md: 3, log: 'Bullish gold call', intel: { commodity: 'GOLD', direction: 'up', strength: 2 } } },
      { label: 'Neutral — wait for catalyst',   effect: { stat: { decision: 1 }, md: 1, log: 'Neutral gold call' } },
      { label: 'Bearish — USD strengthening',   effect: { stat: { decision: 2 }, md: 2, log: 'Bearish gold call', intel: { commodity: 'GOLD', direction: 'down', strength: 2 } } }
    ]),
  card('l2', 'Lloyds insurance chatter',
    "At Lloyds, an insurer mentions rising hull premiums on Gulf routes. Geopolitical risk may be priced higher than the market thinks.",
    [
      { label: 'Note in journal, trade later',   effect: { stat: { decision: 4, knowledge: 3 }, log: 'Noted Lloyds hull insight', intel: { commodity: 'CRUDE', direction: 'up', strength: 2 } } },
      { label: 'Ignore — insurance always fearmongers', effect: { stat: { decision: -2 }, log: 'Dismissed insurance note' } }
    ]),
  card('l3', 'A client lunch at Sweetings',
    "A commodity fund PM is picking your brain over oysters. He lets slip a chunk of new Chinese copper demand in the pipeline.",
    [
      { label: 'Ask follow-up questions',     effect: { stat: { decision: 3, knowledge: 4 }, md: 1, log: 'Extracted copper view', intel: { commodity: 'COPPER', direction: 'up', strength: 2 } } },
      { label: 'Listen politely, no probing', effect: { stat: { decision: 1, knowledge: 2 }, log: 'Heard copper chatter' } }
    ]),
  card('l4', 'Hartwell tests you',
    "\"Summarise the relationship between real rates and gold in one sentence.\"",
    [
      { label: '"Gold rises when real rates fall"',           effect: { stat: { decision: 3, knowledge: 2 }, md: 3, log: 'Answered well' } },
      { label: '"It\'s about safe-haven demand"',              effect: { stat: { decision: 1, knowledge: 1 }, md: 0, log: 'Partial answer' } },
      { label: 'Fumble the answer',                            effect: { stat: { decision: -2 }, md: -2, log: 'Fumbled Hartwell\'s test' } }
    ]),
  card('l5', 'Late night spreadsheet',
    "You spot what looks like a correlation between OPEC compliance lag and WTI. Want to formalise it?",
    [
      { label: 'Stay late and model it',   effect: { stat: { knowledge: 8, decision: 3 }, energy: 18, log: 'Modelled OPEC-WTI lag' } },
      { label: 'Go home',                  effect: { stat: { knowledge: 0 }, energy: -6, log: 'Went home' } }
    ]),
  card('l6', 'A pushy broker',
    "A broker is pitching a structured product that promises \"defined risk\" exposure to crude. The structure is opaque.",
    [
      { label: 'Ask for the full term sheet', effect: { stat: { decision: 4, risk: 3 }, log: 'Demanded term sheet' } },
      { label: 'Accept a small trial size',   effect: { stat: { decision: -2, risk: -2 }, log: 'Took structured product trial' } },
      { label: 'Politely decline',             effect: { stat: { decision: 2, risk: 2 }, log: 'Declined broker pitch' } }
    ]),
  card('l7', 'The rival trader appears',
    "Laura Kemp from a competitor firm is at your bar. She compliments your recent trade — then asks about your book.",
    [
      { label: 'Smile, change the subject', effect: { stat: { decision: 3 }, log: 'Deflected Kemp' } },
      { label: 'Admit to a trimmed position', effect: { stat: { decision: -4, risk: -2 }, flag: { key: 'complianceWarning', value: 1 }, log: 'Leaked position — compliance' } }
    ]),
  card('l8', 'Commute reading',
    "The train to Canary Wharf is 30 minutes. You have a dense note on LNG export capacity.",
    [
      { label: 'Read it cover to cover',  effect: { stat: { knowledge: 5 }, log: 'Read LNG note', intel: { commodity: 'NATGAS', direction: 'up', strength: 1 } } },
      { label: 'Close your eyes',         effect: { stat: {}, energy: -6, log: 'Rested on commute' } }
    ]),
  card('l9', 'Hartwell\'s quiet warning',
    "Hartwell pulls you aside. \"I've noticed your risk usage creeping up. Are you comfortable where you are?\"",
    [
      { label: 'Defend your positioning',   effect: { stat: { decision: 2, risk: -3 }, md: -1, log: 'Defended risk' } },
      { label: 'Acknowledge, trim tomorrow',effect: { stat: { risk: 5, decision: 3 }, md: 2, log: 'Agreed to trim risk' } }
    ]),
  card('l10', 'Regulator on the line',
    "The FCA wants clarification on a trade from last week. Your paperwork is slightly late.",
    [
      { label: 'Handle it personally, clean up records', effect: { stat: { decision: 4, risk: 3 }, energy: 6, log: 'Handled FCA query' } },
      { label: 'Pass to compliance',                     effect: { stat: { decision: 1 }, log: 'Passed to compliance' } }
    ]),
  card('l11', 'A research gem',
    "Research publishes a piece on Black Sea grain flows. It contradicts the desk narrative.",
    [
      { label: 'Read and challenge the desk view', effect: { stat: { knowledge: 5, decision: 3 }, log: 'Challenged wheat narrative', intel: { commodity: 'WHEAT', direction: 'up', strength: 2 } } },
      { label: 'Stick with the desk view',          effect: { stat: { decision: -1 }, log: 'Stayed with desk view' } }
    ]),
  card('l12', 'Networking at The Ned',
    "A mining executive is at the bar. He\'s half-drunk and loose-lipped about a disruption.",
    [
      { label: 'Buy him a drink, listen',   effect: { stat: { knowledge: 4, decision: 2 }, energy: 8, log: 'Mining exec intel', intel: { commodity: 'COPPER', direction: 'up', strength: 2 } } },
      { label: 'Stay professional, short chat', effect: { stat: { decision: 1 }, log: 'Short professional chat' } }
    ]),
  card('l13', 'An intern asks for help',
    "A new intern is floundering on a gold correlation project.",
    [
      { label: 'Spend 30 minutes teaching', effect: { stat: { decision: 2, knowledge: 2 }, md: 1, log: 'Helped intern' } },
      { label: 'Brush off — too busy',      effect: { stat: { decision: -1 }, md: -1, log: 'Brushed off intern' } }
    ]),
  card('l14', 'A morning without internet',
    "The desk connectivity goes down 10 minutes before the open.",
    [
      { label: 'Stay calm, use the phone',   effect: { stat: { decision: 5, risk: 3 }, energy: 8, log: 'Traded by phone' } },
      { label: 'Panic',                      effect: { stat: { decision: -3, risk: -2 }, energy: 12, log: 'Panicked during outage' } }
    ]),
  card('l15', 'Weekend trip offer',
    "A colleague offers you their country cottage for the weekend.",
    [
      { label: 'Accept — recharge',  effect: { stat: {}, energy: -20, log: 'Weekend cottage — rested' } },
      { label: 'Decline — study',    effect: { stat: { knowledge: 6 }, energy: 10, log: 'Weekend study session' } }
    ]),
  card('l16', 'Tom Chen needs help',
    "Tom Chen, your desk colleague, is stuck on a gold correlation model. He asks quietly if you have 20 minutes.",
    [
      { label: 'Help him work through it', effect: { stat: { decision: 2, knowledge: 2 }, charRelationship: { charId: 'tom_chen', delta: 2 }, log: 'Helped Tom Chen with model' } },
      { label: 'Too busy right now',        effect: { stat: {}, charRelationship: { charId: 'tom_chen', delta: -1 }, log: 'Declined to help Tom Chen' } }
    ]),
  card('l17', 'Fiona Blake challenges you',
    "Fiona Blake glances at your screen. 'Is that your whole crude thesis? I would have gone the other way.'",
    [
      { label: 'Defend your thesis clearly', effect: { stat: { decision: 3, knowledge: 2 }, charRelationship: { charId: 'fiona_blake', delta: 1 }, log: 'Defended thesis to Fiona Blake' } },
      { label: 'Ask what she is seeing',      effect: { stat: { knowledge: 4, decision: 2 }, charRelationship: { charId: 'fiona_blake', delta: 1 }, log: 'Listened to Fiona Blake counter-view' } },
      { label: 'Ignore her',                  effect: { stat: { decision: -1 }, charRelationship: { charId: 'fiona_blake', delta: -2 }, log: 'Ignored Fiona Blake' } }
    ]),
  card('l18', "James O'Connor takes you aside",
    "James O'Connor pulls you aside at the end of the day. 'You are making good calls, but you need to learn to sit on your hands. The best traders wait.'",
    [
      { label: 'Take it seriously',        effect: { stat: { decision: 3, risk: 3 }, md: 1, charRelationship: { charId: 'james_oconnor', delta: 2 }, log: "Took O'Connor's patience advice" } },
      { label: 'Thank him but disagree',   effect: { stat: { decision: 1 }, charRelationship: { charId: 'james_oconnor', delta: 0 }, log: "Thanked O'Connor, stayed own course" } }
    ]),
  card('l19', 'Sarah Abbott calls with a hard question',
    "Sarah Abbott is direct: 'You told me gold was going higher. It has not. When does your thesis break?'",
    [
      { label: 'Give a clear stop-loss thesis', effect: { stat: { decision: 4, knowledge: 3 }, md: 2, charRelationship: { charId: 'sarah_abbott', delta: 2 }, log: 'Gave Abbott stop-loss framework' } },
      { label: 'Defend and stay bullish',       effect: { stat: { decision: 1 }, md: 0, charRelationship: { charId: 'sarah_abbott', delta: -1 }, log: 'Defended gold thesis to Abbott' } },
      { label: 'Admit the thesis is weakening', effect: { stat: { decision: 3, risk: 2 }, md: 1, charRelationship: { charId: 'sarah_abbott', delta: 1 }, log: 'Admitted thesis weakness to Abbott' } }
    ]),
  card('l20', 'Deirdre sorts something',
    "Deirdre Walsh quietly emails you: 'I moved your desk review to Thursday — the MD has something on Wednesday.' You had not asked her to.",
    [
      { label: 'Thank her warmly',     effect: { stat: { decision: 1 }, charRelationship: { charId: 'deirdre_walsh', delta: 2 }, log: 'Thanked Deirdre Walsh for scheduling help' } },
      { label: 'Do not acknowledge it', effect: { stat: {}, charRelationship: { charId: 'deirdre_walsh', delta: -1 }, log: 'Ignored Deirdre Walsh help' } }
    ]),
  card('l21', 'The pub after close',
    "The desk is heading to the Blind Pig after close. It has been a tough week. You could use a drink.",
    [
      { label: 'Join them',   effect: { stat: {}, md: 2, energy: 10, log: 'Pub after close with desk team' } },
      { label: 'Go home',     effect: { stat: { knowledge: 3 }, energy: -5, log: 'Went home instead of pub' } }
    ]),
  card('l22', 'A new intern arrives',
    "A new intern joins the London desk. She looks terrified. The senior traders are ignoring her.",
    [
      { label: 'Take 10 minutes to show her around', effect: { stat: { decision: 2 }, md: 1, log: 'Helped new intern settle in' } },
      { label: 'Leave her to it — sink or swim',      effect: { stat: {}, log: 'Let intern figure it out alone' } }
    ])
]

// Geneva
export const GENEVA_CARDS = [
  card('g1', 'Voss arrives at 6:15am',
    "Voss is in before you. \"Tell me what moved overnight that matters.\"",
    [
      { label: 'Asian PMI, two bps on bunds', effect: { stat: { decision: 4, knowledge: 3 }, md: 3, log: 'Strong overnight brief' } },
      { label: 'Only the headline prices',    effect: { stat: { decision: -1 }, md: -1, log: 'Weak overnight brief' } }
    ]),
  card('g2', 'Shipping broker lunch',
    "A shipping broker hints at freight rate firmness out of Brazil.",
    [
      { label: 'Dig for specifics',  effect: { stat: { decision: 3, knowledge: 3 }, log: 'Freight intel', intel: { commodity: 'WHEAT', direction: 'up', strength: 2 } } },
      { label: 'Polite chat only',   effect: { stat: { decision: 1 }, log: 'Polite chat with broker' } }
    ]),
  card('g3', 'Geneva winter evening',
    "The lake is frozen at the edges. Your apartment is warm. You have a spreadsheet open.",
    [
      { label: 'Work another hour',  effect: { stat: { knowledge: 5 }, energy: 10, log: 'Late work on model' } },
      { label: 'Walk along the lake',effect: { stat: {}, energy: -8, log: 'Walked the lake' } }
    ]),
  card('g4', 'UN corridor whisper',
    "At a UN reception, a delegate mentions a coming food security alert.",
    [
      { label: 'Note, verify with research', effect: { stat: { decision: 4, knowledge: 3 }, log: 'UN food alert', intel: { commodity: 'WHEAT', direction: 'up', strength: 3 } } },
      { label: 'Treat as rumour',            effect: { stat: { decision: 0 }, log: 'Ignored UN whisper' } }
    ]),
  card('g5', 'A Russian client',
    "A client wants to move a large wheat cargo but asks about routing through sanctioned waters.",
    [
      { label: 'Refuse firmly',             effect: { stat: { decision: 5, risk: 5 }, log: 'Refused sanctioned route' } },
      { label: 'Explore a legal structure', effect: { stat: { decision: 2, risk: -2 }, log: 'Explored sanction workaround' } },
      { label: 'Accept the business',       effect: { stat: { decision: -10, risk: -10 }, flag: { key: 'complianceWarning', value: 2 }, log: 'Accepted sanctioned cargo' } }
    ]),
  card('g6', 'Voss tests stress VAR',
    "\"If wheat gaps 15% overnight, how much do we lose?\"",
    [
      { label: 'Calculate precisely',        effect: { stat: { decision: 4, knowledge: 4, risk: 3 }, md: 3, log: 'Nailed VAR question' } },
      { label: 'Give a rough estimate',      effect: { stat: { decision: 1 }, md: 0, log: 'Rough VAR answer' } }
    ]),
  card('g7', 'Analytics Lab afternoon',
    "Research has a new commodity-equity correlation model.",
    [
      { label: 'Learn the model',  effect: { stat: { knowledge: 6 }, energy: 9, log: 'Learned new model' } },
      { label: 'Stick with what you know', effect: { stat: {}, log: 'Passed on new model' } }
    ]),
  card('g8', 'Late memo from Voss',
    "A 2am email: \"Think about whether our crude exposure is too correlated with copper. Reply by 7am.\"",
    [
      { label: 'Reply with a diversified view', effect: { stat: { decision: 4, knowledge: 3 }, md: 3, log: 'Answered late memo', energy: 10 } },
      { label: 'Ignore, reply later',           effect: { stat: { decision: -2 }, md: -2, log: 'Skipped late memo' } }
    ]),
  card('g9', 'Swiss regulator visit',
    "FINMA inspectors are on the floor for a spot review.",
    [
      { label: 'Be fully transparent',   effect: { stat: { decision: 4, risk: 4 }, log: 'FINMA — clean' } },
      { label: 'Be guarded',             effect: { stat: { decision: -3, risk: -3 }, log: 'Guarded with FINMA' } }
    ]),
  card('g10', 'Ski weekend invite',
    "Client invites you skiing in Verbier.",
    [
      { label: 'Accept — relationship', effect: { stat: { decision: 1 }, md: 1, energy: -14, log: 'Verbier weekend' } },
      { label: 'Decline — stay sharp',  effect: { stat: { knowledge: 3 }, log: 'Stayed and studied' } }
    ]),
  card('g11', 'Geneva morning jog',
    "You run along the Rhône before work.",
    [
      { label: 'Full 40 minutes', effect: { stat: {}, energy: -10, log: 'Long morning run' } },
      { label: 'Cut it short',    effect: { stat: {}, energy: -4, log: 'Short run' } }
    ]),
  card('g12', 'Voss mentions a rival',
    "Voss mentions that a rival trader at a competitor is \"the one to beat this year.\"",
    [
      { label: 'Take it as motivation', effect: { stat: { decision: 3 }, md: 1, log: 'Took rival comment as motivation' } },
      { label: 'Privately panic',       effect: { stat: { decision: -2, risk: -2 }, log: 'Panicked about rival' } }
    ]),
  card('g13', 'Unicorn offer',
    "A startup trading shop offers you a role with equity.",
    [
      { label: 'Politely decline',    effect: { stat: { decision: 2 }, md: 1, log: 'Declined startup offer' } },
      { label: 'Consider seriously',  effect: { stat: { decision: -1 }, md: -2, log: 'Considered startup offer' } }
    ]),
  card('g14', 'A long Sunday',
    "Sunday in Geneva. Rain. You could study or decompress.",
    [
      { label: 'Study',     effect: { stat: { knowledge: 5 }, energy: 8, log: 'Sunday study' } },
      { label: 'Decompress',effect: { stat: {}, energy: -15, log: 'Sunday rest' } }
    ]),
  card('g15', 'Voss promotion hint',
    "\"There's a possibility of moving to Singapore next cycle if you\'re ready.\"",
    [
      { label: 'Show readiness', effect: { stat: { decision: 2 }, md: 2, log: 'Signalled readiness' } },
      { label: 'Play it cool',   effect: { stat: { decision: 0 }, md: 0, log: 'Non-committal' } }
    ]),
  card('g16', 'Lucas Morel shares a grain call',
    "Lucas Morel stops by your desk. 'I have been watching Argentine precipitation data for six weeks. I think the wheat thesis is wrong.' He hands you his spreadsheet.",
    [
      { label: 'Engage seriously, review his data', effect: { stat: { knowledge: 5, decision: 3 }, charRelationship: { charId: 'lucas_morel', delta: 2 }, log: 'Reviewed Lucas Morel wheat model', intel: { commodity: 'WHEAT', direction: 'down', strength: 2 } } },
      { label: 'Polite interest, move on',           effect: { stat: { knowledge: 1 }, charRelationship: { charId: 'lucas_morel', delta: 0 }, log: 'Polite interest in Lucas model' } }
    ]),
  card('g17', 'Anna Petrova takes the other side',
    "Anna Petrova trades against your crude position. She smiles across the desk. 'I do not believe in your thesis.'",
    [
      { label: 'Check your thesis for holes', effect: { stat: { decision: 4, knowledge: 3 }, charRelationship: { charId: 'anna_petrova', delta: 1 }, log: 'Stress-tested thesis after Anna challenge' } },
      { label: 'Hold your ground',             effect: { stat: { decision: 2 }, charRelationship: { charId: 'anna_petrova', delta: -1 }, log: 'Held crude position against Anna' } }
    ]),
  card('g18', 'Marc Voss Jr. reading group',
    "Marc Voss Jr. invites you to a Friday afternoon reading group on commodity market microstructure. Optional.",
    [
      { label: 'Attend — rare opportunity', effect: { stat: { knowledge: 8, decision: 2 }, charRelationship: { charId: 'marc_voss_jr', delta: 3 }, md: 2, energy: 6, log: 'Attended Voss reading group' } },
      { label: 'Skip — too busy',            effect: { stat: {}, charRelationship: { charId: 'marc_voss_jr', delta: -1 }, log: 'Skipped Voss reading group' } }
    ]),
  card('g19', 'David Kumar\'s freight question',
    "David Kumar calls. 'If freight rates on panamax vessels rise 20%, what does that do to your FOB wheat price thesis?' He waits.",
    [
      { label: 'Work through it carefully',        effect: { stat: { decision: 4, knowledge: 4 }, md: 3, charRelationship: { charId: 'david_kumar', delta: 2 }, log: 'Answered Kumar freight question correctly' } },
      { label: 'Buy time, research and call back', effect: { stat: { decision: 1, knowledge: 2 }, charRelationship: { charId: 'david_kumar', delta: 0 }, log: 'Asked Kumar for time on freight question' } },
      { label: 'Answer confidently but wrongly',   effect: { stat: { decision: -4 }, md: -3, charRelationship: { charId: 'david_kumar', delta: -3 }, log: 'Gave wrong freight answer to Kumar' } }
    ]),
  card('g20', 'Helene Muller holds the door',
    "Helene Muller stops you in the corridor. 'Mr Voss would like five minutes with you after the 4pm close. Nothing urgent.' She smiles.",
    [
      { label: 'Prepare thoroughly',   effect: { stat: { decision: 3, knowledge: 2 }, charRelationship: { charId: 'helene_muller', delta: 1 }, log: 'Prepared for Voss meeting' } },
      { label: 'Walk in cold',          effect: { stat: { decision: 1 }, charRelationship: { charId: 'helene_muller', delta: 0 }, log: 'Walked into Voss meeting unprepared' } }
    ])
]

// Singapore (abbreviated — 15 cards)
export const SINGAPORE_CARDS = [
  card('s1', 'Tan at 7am', "Tan: \"What do you make of the overnight PMI?\"",
    [ { label: 'Sharp take on sub-indices', effect: { stat: { decision: 4, knowledge: 3 }, md: 3, log: 'Impressed Tan with PMI read', intel: { commodity: 'COPPER', direction: 'up', strength: 2 } } },
      { label: 'Generic answer',             effect: { stat: { decision: -1 }, md: -1, log: 'Weak PMI answer' } } ]),
  card('s2', 'LNG cargo opportunity', "Keppel broker offers participation in a prompt LNG cargo.",
    [ { label: 'Analyse deeply', effect: { stat: { decision: 3, knowledge: 3 }, log: 'Analysed LNG cargo', intel: { commodity: 'NATGAS', direction: 'up', strength: 2 } } },
      { label: 'Pass — not your speciality', effect: { stat: { decision: 1 }, log: 'Passed on LNG cargo' } } ]),
  card('s3', 'Hawker stall regular',
    "An old trader at the laksa stall shares a view on copper.",
    [ { label: 'Ask follow-up questions', effect: { stat: { knowledge: 3 }, log: 'Hawker copper wisdom', intel: { commodity: 'COPPER', direction: 'up', strength: 1 } } },
      { label: 'Just enjoy the laksa', effect: { stat: {}, energy: -5, log: 'Laksa only' } } ]),
  card('s4', 'Marina Bay corporate event',
    "A refiner wants to sound out your team on gasoline cracks.",
    [ { label: 'Engage thoughtfully', effect: { stat: { decision: 3, knowledge: 2 }, log: 'Engaged refiner' } },
      { label: 'Polite distance',      effect: { stat: { decision: 0 }, log: 'Kept distance from refiner' } } ]),
  card('s5', 'Regulatory query (MAS)',
    "MAS asks about a trade with an offshore counterparty.",
    [ { label: 'Fully transparent', effect: { stat: { decision: 4, risk: 4 }, log: 'Transparent with MAS' } },
      { label: 'Defer to legal',    effect: { stat: { decision: 1 }, log: 'Deferred to legal' } } ]),
  card('s6', 'Tan wants a trade pitch',
    "\"Pitch me one trade. One.\"",
    [ { label: 'Pitch long natgas', effect: { stat: { decision: 4 }, md: 3, log: 'Pitched long natgas', intel: { commodity: 'NATGAS', direction: 'up', strength: 2 } } },
      { label: 'Pitch short copper',effect: { stat: { decision: 3 }, md: 2, log: 'Pitched short copper', intel: { commodity: 'COPPER', direction: 'down', strength: 2 } } },
      { label: 'Hedge a tail risk', effect: { stat: { decision: 4, risk: 3 }, md: 2, log: 'Pitched tail hedge' } } ]),
  card('s7', 'Port walk',
    "You spend an hour watching Keppel port traffic.",
    [ { label: 'Observe and note flows', effect: { stat: { knowledge: 4 }, energy: 8, log: 'Port observation' } },
      { label: 'Take photos and leave',  effect: { stat: {}, log: 'Photos only' } } ]),
  card('s8', 'Humid overnight storm',
    "A storm disrupts commute.",
    [ { label: 'Work from home',  effect: { stat: { decision: 1 }, energy: -3, log: 'WFH storm day' } },
      { label: 'Brave the rain',  effect: { stat: { decision: 2 }, energy: 10, log: 'Battled in to the desk' } } ]),
  card('s9', 'Chinese client dinner',
    "A client invites you to dinner at a private club.",
    [ { label: 'Accept — build relationship', effect: { stat: { decision: 1 }, md: 2, energy: 12, log: 'Client dinner' } },
      { label: 'Decline gracefully',          effect: { stat: {}, log: 'Declined dinner' } } ]),
  card('s10', 'Tan\'s cryptic aside',
    "\"Watch freight rates for me this week.\"",
    [ { label: 'Build a freight dashboard', effect: { stat: { decision: 3, knowledge: 4 }, md: 3, log: 'Built freight dashboard' } },
      { label: 'Check once a day',           effect: { stat: { decision: 0 }, log: 'Occasional freight checks' } } ]),
  card('s11', 'Quiet morning at the apartment',
    "Rare morning without urgency.",
    [ { label: 'Sleep in',     effect: { stat: {}, energy: -12, log: 'Slept in' } },
      { label: 'Read research',effect: { stat: { knowledge: 5 }, energy: 4, log: 'Morning research' } } ]),
  card('s12', 'A job poach attempt',
    "Recruiter from a hedge fund calls.",
    [ { label: 'Politely decline', effect: { stat: { decision: 2 }, md: 1, log: 'Declined recruiter' } },
      { label: 'Hear them out',    effect: { stat: { decision: 0 }, md: -1, log: 'Heard recruiter out' } } ]),
  card('s13', 'An algo trader shares findings',
    "A quant tells you about a copper-PMI lead-lag pattern.",
    [ { label: 'Study it carefully', effect: { stat: { knowledge: 6, decision: 3 }, log: 'Learned copper-PMI pattern', intel: { commodity: 'COPPER', direction: 'up', strength: 2 } } },
      { label: 'Thank and move on',  effect: { stat: { knowledge: 1 }, log: 'Polite nod to quant' } } ]),
  card('s14', 'Weekend at Sentosa',
    "A beach weekend.",
    [ { label: 'Full rest',   effect: { stat: {}, energy: -18, log: 'Sentosa weekend' } },
      { label: 'Half day',    effect: { stat: { knowledge: 2 }, energy: -10, log: 'Half beach / half study' } } ]),
  card('s15', 'Emergency desk cover',
    "A colleague calls in sick. Cover their book for the day.",
    [ { label: 'Accept — learn another book', effect: { stat: { decision: 3, knowledge: 4, risk: -2 }, md: 2, energy: 15, log: 'Covered colleague\'s book' } },
      { label: 'Decline',                      effect: { stat: { decision: -2 }, md: -2, log: 'Declined cover' } } ]),
  card('s16', 'Wei Lin\'s freight alert',
    "Wei Lin pulls up a Bloomberg alert. 'Something is moving in the South China Sea freight corridor. Not on the news yet.'",
    [
      { label: 'Dig into it with Wei',         effect: { stat: { knowledge: 5, decision: 3 }, charRelationship: { charId: 'wei_lin', delta: 2 }, log: 'Investigated Wei freight alert', intel: { commodity: 'NATGAS', direction: 'up', strength: 2 } } },
      { label: 'Note it, wait for confirmation', effect: { stat: { knowledge: 2, decision: 1 }, charRelationship: { charId: 'wei_lin', delta: 0 }, log: 'Noted Wei alert — waited for confirmation' } }
    ]),
  card('s17', 'Ravi Gupta\'s networking dinner',
    "Ravi Gupta invites you to a metals networking dinner at the Fullerton. 'Eight clients, open bar. You should come.'",
    [
      { label: 'Accept — networking matters', effect: { stat: { decision: 2 }, md: 2, charRelationship: { charId: 'ravi_gupta', delta: 2 }, energy: 12, log: 'Attended Ravi networking dinner' } },
      { label: 'Decline — early morning',      effect: { stat: { knowledge: 3 }, charRelationship: { charId: 'ravi_gupta', delta: -1 }, log: 'Declined Ravi dinner' } }
    ]),
  card('s18', 'Linda Ng gives feedback',
    "Linda Ng calls you into her office. 'You are doing well. But you are still waiting for permission. You need to start forming views before you are asked.'",
    [
      { label: 'Take the feedback seriously', effect: { stat: { decision: 4, knowledge: 2 }, md: 3, charRelationship: { charId: 'linda_ng', delta: 3 }, log: 'Took Linda Ng feedback on board' } },
      { label: 'Nod and continue as before',  effect: { stat: { decision: 0 }, charRelationship: { charId: 'linda_ng', delta: 0 }, log: 'Acknowledged Linda feedback superficially' } }
    ]),
  card('s19', 'Hiroshi Tanaka\'s precision',
    "Hiroshi Tanaka sends a detailed email query about a cargo nomination. It has fourteen numbered questions.",
    [
      { label: 'Answer every question precisely', effect: { stat: { decision: 4, knowledge: 3 }, md: 3, charRelationship: { charId: 'hiroshi_tanaka', delta: 3 }, energy: 8, log: 'Answered all 14 Tanaka questions' } },
      { label: 'Answer the key ones, defer the rest', effect: { stat: { decision: 1 }, md: 1, charRelationship: { charId: 'hiroshi_tanaka', delta: 0 }, log: 'Partial Tanaka answer' } }
    ]),
  card('s20', 'Nurul Ismail saves the day',
    "A trade confirmation has a critical error with 30 minutes to cut-off. Nurul Ismail finds it, flags it, and fixes it before anyone notices.",
    [
      { label: 'Thank her properly, in writing', effect: { stat: { decision: 2 }, charRelationship: { charId: 'nurul_ismail', delta: 3 }, log: 'Formally thanked Nurul for saving the trade' } },
      { label: 'Brief thank you, move on',        effect: { stat: { decision: 1 }, charRelationship: { charId: 'nurul_ismail', delta: 1 }, log: 'Brief thanks to Nurul' } }
    ])
]

// Dubai
export const DUBAI_CARDS = [
  card('d1', 'Rashid in the majlis',
    "Rashid pours cardamom coffee. \"Tell me about gold next month.\"",
    [ { label: 'Bullish — CB buying', effect: { stat: { decision: 3, knowledge: 3 }, md: 3, log: 'Bullish gold pitch', intel: { commodity: 'GOLD', direction: 'up', strength: 2 } } },
      { label: 'Neutral',             effect: { stat: { decision: 1 }, md: 1, log: 'Neutral gold view' } } ]),
  card('d2', 'Gold Souk walk',
    "You watch dealers at the Souk. Physical demand is strong.",
    [ { label: 'Note physical-paper basis', effect: { stat: { knowledge: 4, decision: 2 }, log: 'Physical gold observation', intel: { commodity: 'GOLD', direction: 'up', strength: 1 } } },
      { label: 'Casual walk only',          effect: { stat: {}, energy: -4, log: 'Souk walk' } } ]),
  card('d3', 'DMCC networking',
    "Bullion dealers at DMCC are chatty about Indian festival demand.",
    [ { label: 'Ask for volumes',      effect: { stat: { knowledge: 4, decision: 2 }, log: 'Festival demand intel', intel: { commodity: 'GOLD', direction: 'up', strength: 1 } } },
      { label: 'Social chat only',     effect: { stat: { decision: 0 }, log: 'DMCC social chat' } } ]),
  card('d4', 'OPEC source call',
    "A contact at a Gulf ministry hints at a policy shift.",
    [ { label: 'Verify before acting', effect: { stat: { decision: 5, risk: 3 }, log: 'Verified OPEC rumour', intel: { commodity: 'CRUDE', direction: 'up', strength: 2 } } },
      { label: 'Trade on it immediately', effect: { stat: { decision: -3, risk: -4 }, flag: { key: 'complianceWarning', value: 1 }, log: 'Traded on unverified intel' } } ]),
  card('d5', 'Rashid\'s hospitality',
    "Rashid invites you to his home for dinner.",
    [ { label: 'Accept warmly', effect: { stat: {}, md: 4, energy: 10, log: 'Dinner at Rashid\'s' } },
      { label: 'Decline politely', effect: { stat: { decision: -1 }, md: -2, log: 'Declined Rashid\'s invite' } } ]),
  card('d6', 'Desert heat',
    "It\'s 45°C. The office AC is failing.",
    [ { label: 'Power through', effect: { stat: { decision: 1 }, energy: 12, log: 'Worked in heat' } },
      { label: 'WFH',            effect: { stat: { decision: 0 }, energy: 2, log: 'Heat WFH' } } ]),
  card('d7', 'A gold-for-crude swap',
    "An unconventional structured deal appears.",
    [ { label: 'Analyse deeply', effect: { stat: { knowledge: 5, decision: 3 }, log: 'Studied gold-crude swap' } },
      { label: 'Reject — too complex', effect: { stat: { decision: 1 }, log: 'Rejected complex swap' } } ]),
  card('d8', 'Marina jog',
    "Early jog before the heat.",
    [ { label: 'Long run', effect: { stat: {}, energy: -10, log: 'Marina long run' } },
      { label: 'Quick run', effect: { stat: {}, energy: -4, log: 'Marina quick run' } } ]),
  card('d9', 'Rashid tests character',
    "\"Would you front-run your own client if you could?\"",
    [ { label: 'Never',    effect: { stat: { decision: 5, risk: 4 }, md: 4, log: 'Passed ethics test' } },
      { label: 'It depends', effect: { stat: { decision: -5, risk: -3 }, md: -3, log: 'Failed ethics test' } } ]),
  card('d10', 'A late call from London',
    "Hartwell calls at 2am Dubai time with a question.",
    [ { label: 'Answer fully',   effect: { stat: { decision: 3 }, md: 2, energy: 10, log: 'Took London call' } },
      { label: 'Call back at 6am', effect: { stat: { decision: 0 }, md: 0, log: 'Delayed return call' } } ]),
  card('d11', 'Central bank event',
    "Attend a central bank gold reserves panel.",
    [ { label: 'Network and learn', effect: { stat: { knowledge: 5, decision: 2 }, energy: 10, log: 'CB gold panel' } },
      { label: 'Skip it',              effect: { stat: {}, log: 'Skipped CB panel' } } ]),
  card('d12', 'A sovereign client ask',
    "A sovereign wealth fund wants crude hedging advice.",
    [ { label: 'Build full proposal', effect: { stat: { decision: 4, knowledge: 3 }, md: 3, energy: 14, log: 'Built SWF proposal' } },
      { label: 'Pass to senior', effect: { stat: { decision: 1 }, log: 'Passed SWF to senior' } } ]),
  card('d13', 'Evening rooftop',
    "Rooftop bar, sunset over the Gulf.",
    [ { label: 'Small celebration', effect: { stat: {}, energy: -6, log: 'Rooftop evening' } },
      { label: 'Go home early',      effect: { stat: { knowledge: 3 }, energy: -10, log: 'Home early, read' } } ]),
  card('d14', 'A Ramadan morning',
    "Ramadan — the office is quieter.",
    [ { label: 'Quiet research day',    effect: { stat: { knowledge: 5 }, energy: 5, log: 'Ramadan research day' } },
      { label: 'Push for client calls', effect: { stat: { decision: -1 }, md: -1, log: 'Insensitive client push' } } ]),
  card('d15', 'Rashid speaks frankly',
    "\"You could run this desk one day. If you stay patient.\"",
    [ { label: 'Thank him sincerely', effect: { stat: { decision: 2 }, md: 4, log: 'Thanked Rashid' } },
      { label: 'Mention your ambition', effect: { stat: { decision: 1 }, md: 1, log: 'Discussed ambition with Rashid' } } ]),
  card('d16', 'Ahmed Hassan\'s souk intelligence',
    "Ahmed Hassan stops by. 'My cousin at the DMCC says physical gold buyers are pulling forward demand. Festival season is early this year.'",
    [
      { label: 'Ask him for the detail',          effect: { stat: { knowledge: 5, decision: 3 }, charRelationship: { charId: 'ahmed_hassan', delta: 2 }, log: 'Got festival demand intel from Ahmed', intel: { commodity: 'GOLD', direction: 'up', strength: 2 } } },
      { label: 'Note it, verify independently',   effect: { stat: { knowledge: 2 }, charRelationship: { charId: 'ahmed_hassan', delta: 1 }, log: 'Noted Ahmed souk intelligence' } }
    ]),
  card('d17', 'Layla Karimi\'s gambit',
    "Layla Karimi positions herself for a large crude trade in the same direction as you. You are not sure if she is backing your thesis or trying to crowd you out.",
    [
      { label: 'Hold position, ignore her',  effect: { stat: { decision: 2, risk: 1 }, charRelationship: { charId: 'layla_karimi', delta: 0 }, log: 'Held through Layla positioning' } },
      { label: 'Trim and re-evaluate',       effect: { stat: { risk: 3, decision: 2 }, charRelationship: { charId: 'layla_karimi', delta: 0 }, log: 'Trimmed position amid Layla trade' } }
    ]),
  card('d18', 'Omar Rashid walks with you',
    "Omar Rashid says: 'Come, walk with me.' You walk for 20 minutes. He does not mention work. On the way back, he says: 'How are you really doing?'",
    [
      { label: 'Be honest',          effect: { stat: { decision: 3 }, md: 4, charRelationship: { charId: 'omar_rashid', delta: 4 }, log: 'Honest conversation with Omar Rashid' } },
      { label: 'Say everything is fine', effect: { stat: { decision: 1 }, md: 1, charRelationship: { charId: 'omar_rashid', delta: 0 }, log: 'Kept up appearances with Omar' } }
    ]),
  card('d19', 'Priya Shah\'s 30-second test',
    "Priya Shah calls out of nowhere. 'You have 30 seconds. Give me your best commodity idea for the next 90 days. Go.'",
    [
      { label: 'Long gold — CB buying + real rate drop', effect: { stat: { decision: 4, knowledge: 3 }, md: 4, charRelationship: { charId: 'priya_shah', delta: 3 }, log: 'Strong pitch to Priya Shah', intel: { commodity: 'GOLD', direction: 'up', strength: 3 } } },
      { label: 'Short crude — demand revision',          effect: { stat: { decision: 3, knowledge: 2 }, md: 3, charRelationship: { charId: 'priya_shah', delta: 2 }, log: 'Bearish crude pitch to Priya Shah', intel: { commodity: 'CRUDE', direction: 'down', strength: 2 } } },
      { label: 'Hedge — market is two-way',               effect: { stat: { decision: 1 }, md: 1, charRelationship: { charId: 'priya_shah', delta: 0 }, log: 'Non-committal pitch to Priya Shah' } }
    ]),
  card('d20', 'Fatima Al-Zahra\'s message',
    "Fatima Al-Zahra sends a message at 7am: 'Good morning. Mr Rashid asks if you are free for lunch on Thursday. Please confirm by 9am.'",
    [
      { label: 'Confirm immediately',   effect: { stat: { decision: 1 }, charRelationship: { charId: 'fatima_al_zahra', delta: 2 }, md: 2, log: 'Confirmed Rashid lunch promptly' } },
      { label: 'Reply after 9am',       effect: { stat: { decision: -1 }, charRelationship: { charId: 'fatima_al_zahra', delta: -1 }, log: 'Late reply to Fatima — missed window' } }
    ])
]

// Houston
export const HOUSTON_CARDS = [
  card('h1', 'Reyes at the open',
    "Reyes bangs on the desk. \"Brief me on overnight.\"",
    [ { label: 'Crisp, prioritised brief', effect: { stat: { decision: 3 }, md: 3, log: 'Sharp morning brief to Reyes' } },
      { label: 'Meandering brief',         effect: { stat: { decision: -2 }, md: -2, log: 'Meandering brief' } } ]),
  card('h2', 'EIA day',
    "EIA Wednesday — pre-report positioning question.",
    [ { label: 'Flat into release',    effect: { stat: { risk: 4, decision: 2 }, log: 'Flat pre-EIA' } },
      { label: 'Lean long',            effect: { stat: { decision: 0, risk: -1 }, log: 'Leaned long pre-EIA', intel: { commodity: 'CRUDE', direction: 'up', strength: 1 } } },
      { label: 'Lean short',           effect: { stat: { decision: 0, risk: -1 }, log: 'Leaned short pre-EIA', intel: { commodity: 'CRUDE', direction: 'down', strength: 1 } } } ]),
  card('h3', 'Refinery tour',
    "Gulf Coast refinery visit.",
    [ { label: 'Tour fully',   effect: { stat: { knowledge: 6 }, energy: 14, log: 'Full refinery tour' } },
      { label: 'Tour briefly', effect: { stat: { knowledge: 2 }, energy: 5, log: 'Short refinery visit' } } ]),
  card('h4', 'Weather desk warning',
    "A hurricane is forming.",
    [ { label: 'Preposition long gas', effect: { stat: { decision: 2, risk: -1 }, log: 'Pre-hurricane gas long', intel: { commodity: 'NATGAS', direction: 'up', strength: 2 } } },
      { label: 'Wait for landfall',    effect: { stat: { decision: 1, risk: 1 }, log: 'Waited for hurricane' } } ]),
  card('h5', 'BBQ with majors',
    "Majors\' mid-level execs at a BBQ.",
    [ { label: 'Work the room',   effect: { stat: { decision: 2, knowledge: 2 }, md: 1, energy: 10, log: 'Worked BBQ room' } },
      { label: 'Keep to yourself', effect: { stat: {}, energy: 4, log: 'Quiet at BBQ' } } ]),
  card('h6', 'Reyes pushes risk',
    "Reyes: \"We\'re leaving money on the table. Use more leverage.\"",
    [ { label: 'Push back calmly',  effect: { stat: { decision: 4, risk: 4 }, md: 1, log: 'Pushed back on leverage' } },
      { label: 'Agree and lever up',effect: { stat: { risk: -6 }, md: 2, log: 'Increased leverage' } } ]),
  card('h7', 'Compliance flag on a trade',
    "A trade hits a soft compliance threshold.",
    [ { label: 'Self-report',         effect: { stat: { decision: 5, risk: 5 }, log: 'Self-reported compliance' } },
      { label: 'Hope it clears',      effect: { stat: { decision: -5, risk: -5 }, flag: { key: 'complianceWarning', value: 2 }, log: 'Ignored compliance flag' } } ]),
  card('h8', 'Shale CEO roundtable',
    "Invite to an off-record shale CEO dinner.",
    [ { label: 'Attend — deep intel', effect: { stat: { knowledge: 6 }, energy: 12, log: 'Shale CEO dinner', intel: { commodity: 'CRUDE', direction: 'down', strength: 2 } } },
      { label: 'Skip',                 effect: { stat: {}, log: 'Skipped CEO dinner' } } ]),
  card('h9', 'A power trader friend',
    "A power trader offers a gas-power correlation view.",
    [ { label: 'Exchange views',  effect: { stat: { knowledge: 4 }, log: 'Gas-power correlation chat', intel: { commodity: 'NATGAS', direction: 'up', strength: 1 } } },
      { label: 'Too busy',          effect: { stat: { decision: -1 }, log: 'Skipped power trader' } } ]),
  card('h10', 'Ranch weekend',
    "Colleague invites you to his ranch.",
    [ { label: 'Accept — disconnect', effect: { stat: {}, energy: -16, log: 'Ranch weekend' } },
      { label: 'Decline',              effect: { stat: { knowledge: 4 }, log: 'Skipped ranch' } } ]),
  card('h11', 'SEC inquiry',
    "SEC asks about a cross-border flow.",
    [ { label: 'Full transparency', effect: { stat: { decision: 4, risk: 4 }, log: 'SEC transparent' } },
      { label: 'Defer to legal',     effect: { stat: { decision: 1 }, log: 'SEC — deferred' } } ]),
  card('h12', 'A quant arrives on the floor',
    "New quant wants to co-develop a signal.",
    [ { label: 'Collaborate',  effect: { stat: { knowledge: 5, decision: 2 }, energy: 8, log: 'Collaborated with quant' } },
      { label: 'Stay solo',    effect: { stat: {}, log: 'Skipped quant collab' } } ]),
  card('h13', 'Gym before open',
    "5:30am gym.",
    [ { label: 'Full session', effect: { stat: {}, energy: -10, log: 'Full gym session' } },
      { label: 'Quick cardio', effect: { stat: {}, energy: -4, log: 'Quick cardio' } } ]),
  card('h14', 'A fat-finger incident',
    "A junior mis-types an order. You notice.",
    [ { label: 'Catch and correct',   effect: { stat: { decision: 5, risk: 4 }, md: 2, log: 'Caught fat finger' } },
      { label: 'Let it go',             effect: { stat: { decision: -3 }, md: -1, log: 'Missed fat finger' } } ]),
  card('h15', 'Reyes promotion hint',
    "\"You keep your head, you move up fast.\"",
    [ { label: 'Thank and focus', effect: { stat: { decision: 2 }, md: 2, log: 'Reyes promotion note' } },
      { label: 'Ask for specifics',effect: { stat: { decision: 1 }, md: 1, log: 'Asked Reyes for specifics' } } ]),
  card('h16', 'Mike Dalton\'s energy rant',
    "Mike Dalton is fired up. 'If you are not long energy infrastructure, you are wrong. Period.' He slaps a research note on your desk.",
    [
      { label: 'Read the note seriously',     effect: { stat: { knowledge: 5, decision: 2 }, charRelationship: { charId: 'mike_dalton', delta: 2 }, log: 'Read Mike energy infrastructure note', intel: { commodity: 'NATGAS', direction: 'up', strength: 1 } } },
      { label: 'Polite acknowledgment only', effect: { stat: { knowledge: 1 }, charRelationship: { charId: 'mike_dalton', delta: 0 }, log: 'Polite interest in Mike note' } }
    ]),
  card('h17', 'Jessica Park benchmarks you',
    "Jessica Park\'s P&L is up 4% this week. She mentions it twice. Loud enough for the room.",
    [
      { label: 'Let it go, focus',           effect: { stat: { decision: 3 }, charRelationship: { charId: 'jessica_park', delta: 0 }, log: 'Rose above Park P&L posturing' } },
      { label: 'Talk your own book back',     effect: { stat: { decision: -2, risk: -1 }, charRelationship: { charId: 'jessica_park', delta: -2 }, log: 'Matched Park bravado' } }
    ]),
  card('h18', 'Bill Tucker\'s execution note',
    "Bill Tucker slides a Post-it to you. It has one word: 'Sloppy.' He is referring to your trade entry yesterday. No elaboration.",
    [
      { label: 'Ask him what he means',     effect: { stat: { decision: 2, knowledge: 3 }, md: 1, charRelationship: { charId: 'bill_tucker', delta: 2 }, log: 'Asked Tucker to explain note' } },
      { label: 'Think back on it yourself', effect: { stat: { decision: 2, knowledge: 2 }, charRelationship: { charId: 'bill_tucker', delta: 1 }, log: 'Self-reviewed after Tucker note' } },
      { label: 'Ignore it',                  effect: { stat: { decision: -1 }, charRelationship: { charId: 'bill_tucker', delta: -1 }, log: 'Ignored Tucker feedback' } }
    ]),
  card('h19', 'Chen Wei\'s long-term question',
    "Chen Wei calls. 'We are evaluating a 10-year LNG off-take agreement. Where do you think Henry Hub trades in 2034?' He is serious.",
    [
      { label: 'Give a structured scenario view',     effect: { stat: { decision: 4, knowledge: 4 }, md: 3, charRelationship: { charId: 'chen_wei_houston', delta: 3 }, log: 'Gave Chen Wei long-term gas view' } },
      { label: 'Acknowledge uncertainty, discuss drivers', effect: { stat: { decision: 2, knowledge: 2 }, md: 1, charRelationship: { charId: 'chen_wei_houston', delta: 1 }, log: 'Discussed gas drivers with Chen Wei' } }
    ]),
  card('h20', 'Maria Santos\' morning',
    "Maria Santos is on the phone before you have had coffee. Three confirmations, a compliance form, and two broker calls — all lined up.",
    [
      { label: 'Dive in with her',                  effect: { stat: { decision: 2 }, charRelationship: { charId: 'maria_santos', delta: 2 }, log: 'Dove in with Maria on admin' } },
      { label: 'Market first, admin second',         effect: { stat: { decision: 1 }, charRelationship: { charId: 'maria_santos', delta: -1 }, log: 'Prioritised market over Maria queue' } }
    ])
]

export const CITY_CARDS = {
  LONDON: LONDON_CARDS,
  GENEVA: GENEVA_CARDS,
  SINGAPORE: SINGAPORE_CARDS,
  DUBAI: DUBAI_CARDS,
  HOUSTON: HOUSTON_CARDS
}

// ---- Daily life texture cards ---- (appear in all cities, flavour the routine)
export const LIFE_TEXTURE_CARDS = [
  card('lt_commute_read', 'The morning commute',
    "Forty minutes on the train. Your bag has a research note and yesterday's FT.",
    [
      { label: 'Read the research note',     effect: { stat: { knowledge: 4 }, energy: 2, log: 'Commute: read research note' } },
      { label: 'Read the FT',                effect: { stat: { knowledge: 2 }, energy: 1, log: 'Commute: read FT' } },
      { label: 'Close your eyes',            effect: { stat: {}, energy: -8, log: 'Commute: rested' } }
    ]),
  card('lt_lunch_choice', 'Lunch hour',
    "The desk is thinning out. You could eat at your screen or join a group heading to the place around the corner.",
    [
      { label: 'Eat at desk, keep working',  effect: { stat: { knowledge: 3 }, energy: 6, log: 'Desk lunch' } },
      { label: 'Join the group',             effect: { stat: { decision: 1 }, md: 1, energy: -2, log: 'Lunch with colleagues' } }
    ]),
  card('lt_stay_late', 'The desk is empty',
    "It's 7pm. Most people have left. You could run one more analysis or call it a day.",
    [
      { label: 'Stay another hour',          effect: { stat: { knowledge: 4, decision: 1 }, energy: 10, log: 'Stayed late' } },
      { label: 'Pack up, go home',           effect: { stat: {}, energy: -6, log: 'Left on time' } }
    ]),
  card('lt_coffee_chat', 'Coffee machine encounter',
    "You bump into a senior trader at the coffee machine. He asks what you're working on.",
    [
      { label: 'Give a sharp 30-second pitch', effect: { stat: { decision: 3 }, md: 1, log: 'Sharp elevator pitch' } },
      { label: 'Mumble something vague',        effect: { stat: { decision: -1 }, log: 'Weak coffee chat' } }
    ]),
  card('lt_printer', 'Printer queue',
    "You're printing a model. The person ahead of you is from a different desk. They glance at your output.",
    [
      { label: 'Cover it — discretion',      effect: { stat: { risk: 2 }, log: 'Covered printed output' } },
      { label: 'Let it be — just charts',effect: { stat: { risk: -1 }, log: 'Left output visible' } }
    ]),
  card('lt_morning_routine', 'Before the open',
    "You arrive 20 minutes early. The screens are on but the desk is quiet.",
    [
      { label: 'Check overnight Asian session', effect: { stat: { knowledge: 3, decision: 1 }, log: 'Checked Asian overnight' } },
      { label: 'Organise your desk notes',      effect: { stat: { decision: 2 }, energy: 1, log: 'Organised notes' } },
      { label: 'Get breakfast from downstairs',  effect: { stat: {}, energy: -4, log: 'Grabbed breakfast' } }
    ]),
  card('lt_desk_gossip', 'Desk chatter',
    "Two colleagues are debating whether the MD is in a good mood today. One asks your opinion.",
    [
      { label: 'Stay out of it',             effect: { stat: { decision: 2 }, log: 'Avoided desk gossip' } },
      { label: 'Share your read of the room', effect: { stat: { decision: -1 }, md: 1, log: 'Joined desk gossip' } }
    ]),
  card('lt_umbrella', 'The walk to the office',
    "Rain. You forgot your umbrella. Your suit is getting soaked.",
    [
      { label: 'Power through, arrive damp',  effect: { stat: { decision: 1 }, energy: 4, log: 'Arrived soaked' } },
      { label: 'Grab a cab — expensive',       effect: { stat: {}, energy: 0, log: 'Took a cab in the rain' } }
    ]),
  card('lt_screen_time', 'End-of-day screen fatigue',
    "Your eyes are blurring. The charts are starting to look the same.",
    [
      { label: 'Push through — one more hour', effect: { stat: { knowledge: 3 }, energy: 12, log: 'Pushed through fatigue' } },
      { label: 'Step away, fresh eyes tomorrow',effect: { stat: {}, energy: -6, log: 'Rested eyes' } }
    ]),
  card('lt_headhunter', 'A LinkedIn message',
    "A recruiter messages you about an opportunity at a rival firm. Flattering, but distracting.",
    [
      { label: 'Ignore — stay focused',       effect: { stat: { decision: 2 }, md: 1, log: 'Ignored recruiter' } },
      { label: 'Reply politely, keep the door open', effect: { stat: { decision: 0 }, md: -1, log: 'Replied to recruiter' } }
    ]),
  card('lt_fire_alarm', 'Fire alarm',
    "The building fire alarm goes off during a critical market window. Everyone has to evacuate.",
    [
      { label: 'Go calmly, check positions on phone', effect: { stat: { decision: 3, risk: 2 }, energy: 4, log: 'Fire alarm: stayed calm' } },
      { label: 'Panic about open positions',           effect: { stat: { decision: -2, risk: -1 }, energy: 8, log: 'Fire alarm: panicked' } }
    ]),
  card('lt_birthday', 'Someone brought cake',
    "It's someone's birthday on the floor. There's cake in the kitchen.",
    [
      { label: 'Quick slice, back to work',    effect: { stat: {}, energy: -2, log: 'Birthday cake break' } },
      { label: 'Skip it — too busy',           effect: { stat: { knowledge: 1 }, energy: 2, log: 'Skipped birthday cake' } }
    ]),
  card('lt_mentor_passing', 'A nod from the senior desk',
    "The head of desk walks past. He pauses, looks at your screen, and nods. Then moves on.",
    [
      { label: 'Take it as quiet approval',    effect: { stat: { decision: 2 }, md: 1, log: 'Senior nod of approval' } },
      { label: 'Wonder if it meant anything',  effect: { stat: {}, log: 'Over-analysed a nod' } }
    ]),
  card('lt_gym_before', 'Early morning workout',
    "Your alarm went off at 5:30. The hotel gym is empty.",
    [
      { label: '45 minutes, full session',     effect: { stat: {}, energy: -12, log: 'Early gym session' } },
      { label: 'Sleep the extra 45',           effect: { stat: {}, energy: -6, log: 'Extra sleep' } }
    ]),
  card('lt_vending', 'Afternoon slump',
    "3pm. Your energy is fading. The vending machine or a walk?",
    [
      { label: 'Coffee and push through',      effect: { stat: { knowledge: 2 }, energy: 4, log: 'Afternoon coffee push' } },
      { label: 'Quick walk around the block',  effect: { stat: {}, energy: -5, log: 'Afternoon walk' } }
    ])
]

// Weekend cards — lighter, more personal
export const WEEKEND_CARDS = [
  card('w_rest',    'A quiet Saturday morning', "Rest at the apartment. The week was heavy.",
    [ { label: 'Sleep in, breakfast slowly', effect: { stat: {}, energy: -20, log: 'Weekend rest' } } ]),
  card('w_study',   'Study the markets', "An afternoon with charts and a highlighter.",
    [ { label: 'Deep dive into a commodity', effect: { stat: { knowledge: 10 }, energy: 8, log: 'Weekend study' } } ]),
  card('w_family',  'Call home', "Your family calls. It\'s been weeks.",
    [ { label: 'Long call',  effect: { stat: {}, energy: -6, log: 'Called family' } } ]),
  card('w_walk',    'City walk', "Explore a new neighbourhood.",
    [ { label: 'Wander for hours', effect: { stat: { knowledge: 2 }, energy: -10, log: 'City walk' } } ]),
  card('w_journal', 'Review the trade journal', "Sit with the week\'s decisions.",
    [ { label: 'Full retrospective', effect: { stat: { decision: 5, knowledge: 3 }, energy: 6, log: 'Journal review' } } ]),
  card('w_press',   'Read the weekend press', "The Economist, FT Weekend, Barron\'s.",
    [ { label: 'Read thoroughly', effect: { stat: { knowledge: 6 }, energy: 4, log: 'Weekend press', intel: { commodity: 'CRUDE', direction: 'up', strength: 1 } } } ])
]

// Market-aware situation cards — shown when market conditions match
// These supplement the existing card pool with context-specific scenarios

export const MARKET_AWARE_CARDS = [
  {
    id: 'losing_position_thesis',
    title: 'Position Review',
    marketCondition: 'losing_position', // triggered when player has position down >5%
    body: 'Your position is down. The MD stops by your desk and glances at the screen. He doesn\'t say anything immediately. Then: "Is the thesis still intact — or are you hoping?" You know the difference matters.',
    choices: [
      {
        id: 'thesis_intact',
        label: 'The thesis is intact. The variable I traded on hasn\'t changed. I\'m holding.',
        outcome: 'positive',
        statDelta: { decision: 2 },
        consequence: 'Standing behind a clear, unchanged thesis under pressure is what separates disciplined traders from reactive ones.',
      },
      {
        id: 'review_and_cut',
        label: 'The thesis has weakened. I\'ll reduce the position and re-evaluate.',
        outcome: 'positive',
        statDelta: { decision: 2, risk: 1 },
        consequence: 'Cutting when the thesis changes — not when the price moves — is the right discipline. Capital protection is always the priority.',
      },
      {
        id: 'hope',
        label: 'The market will come back. Give it more time.',
        outcome: 'negative',
        statDelta: { decision: -1 },
        consequence: '"Hope" is not a trading strategy. Holding without a clear thesis is the most common cause of large losses.',
      }
    ]
  },
  {
    id: 'big_win_discipline',
    title: 'After the Win',
    marketCondition: 'recent_big_win', // triggered after a trade > £500 profit
    body: 'You just closed a significant winner. The desk noticed. Your colleague mentions: "Nice call. You sizing up next?" You feel the pull to go bigger on the next trade. Your recent success feels like evidence that you\'ve figured something out.',
    choices: [
      {
        id: 'stay_disciplined',
        label: 'Same size. Process doesn\'t change because the last trade worked.',
        outcome: 'positive',
        statDelta: { decision: 3, risk: 1 },
        consequence: 'This is the correct answer. Overconfidence after wins is one of the most dangerous biases in trading. Your edge doesn\'t increase because your last trade made money.'
      },
      {
        id: 'size_up',
        label: 'Size up on the next trade — momentum is on my side.',
        outcome: 'negative',
        statDelta: { decision: -1, risk: -1 },
        consequence: 'Sizing up after wins is a classic overconfidence mistake. It often leads to a large loss that wipes out several winning trades. Process consistency is the goal.'
      }
    ]
  },
  {
    id: 'opec_positioning',
    marketCondition: 'opec_elevated', // triggered when opec compliance variable is notable
    title: 'Pre-OPEC Decision',
    body: 'OPEC meets in two days. Compliance has been inconsistent — some members are over their quota, others are cutting. The market is split on the outcome. You don\'t have a crude position. Your research suggests a cut is more likely than the consensus expects.',
    choices: [
      {
        id: 'position_early',
        label: 'Position long crude now — the research edge justifies acting early.',
        outcome: 'positive',
        statDelta: { decision: 2, knowledge: 1 },
        consequence: 'Positioning before a known catalyst based on independent research is exactly how traders build their edge. The risk: being early if the meeting is delayed or inconclusive.'
      },
      {
        id: 'wait_for_outcome',
        label: 'Wait for the announcement — confirmed moves are safer.',
        outcome: 'neutral',
        statDelta: { risk: 1 },
        consequence: 'Waiting for confirmation reduces risk but often means entering after most of the move has happened. The right answer depends on your conviction level and thesis quality.'
      },
      {
        id: 'research_more',
        label: 'Do more research first — check compliance data and shipping records.',
        outcome: 'positive',
        statDelta: { knowledge: 2, decision: 1 },
        consequence: 'More information before a significant event is rarely wasted. The research habit is what distinguishes experienced traders from those who rely on intuition.'
      }
    ]
  },
  {
    id: 'drawdown_recovery',
    marketCondition: 'drawdown', // triggered when equity is down >8% from peak
    title: 'The Drawdown',
    body: 'You\'re in a drawdown. Not catastrophic — but noticeable. Your equity is down from its peak. The MD hasn\'t said anything yet. The tendency now is to trade more to make it back. That\'s the wrong instinct.',
    choices: [
      {
        id: 'reduce_risk',
        label: 'Reduce position size and stop actively trading until I understand what went wrong.',
        outcome: 'positive',
        statDelta: { decision: 3, risk: 2 },
        consequence: 'During a drawdown, the first priority is stopping the bleeding. Smaller sizes protect capital. Understanding what went wrong before trading again is the professional response.'
      },
      {
        id: 'trade_back',
        label: 'Trade more aggressively to make it back quickly.',
        outcome: 'negative',
        statDelta: { decision: -2, risk: -2 },
        consequence: '"Revenge trading" — trying to recover losses by increasing risk — is the most reliable way to turn a manageable drawdown into a catastrophic one.'
      },
      {
        id: 'post_mortem',
        label: 'Run a post-mortem on the last 5 trades before placing any new ones.',
        outcome: 'positive',
        statDelta: { decision: 2, knowledge: 2 },
        consequence: 'A structured review of what went wrong is the correct response to any significant drawdown. Trade analysis, not trade volume, is what ends drawdowns.'
      }
    ]
  }
]

// Select a market-aware card based on current game state
export function selectMarketAwareCard(state) {
  const positions = state.positions || []
  const closedTrades = state.closedTrades || []
  const equity = state.cash || 0
  const peakEquity = state.peakEquity || equity
  const variables = state.variables || {}

  // Check for losing position
  const losingPosition = positions.find(p => {
    if (p.type === 'spread' || p.type === 'option') return false
    const cur = state.prices?.[p.commodityId]
    if (!cur || !p.entryPrice) return false
    const move = (cur - p.entryPrice) / p.entryPrice
    return (p.direction === 'long' && move < -0.05) || (p.direction === 'short' && move > 0.05)
  })

  if (losingPosition) {
    const cur = state.prices?.[losingPosition.commodityId]
    const move = cur ? ((cur - losingPosition.entryPrice) / losingPosition.entryPrice) : 0
    const pct = (Math.abs(move) * 100).toFixed(1) + '%'
    const card = MARKET_AWARE_CARDS.find(c => c.marketCondition === 'losing_position')
    if (card) {
      const dynamicBody = `Your ${losingPosition.commodityId} ${losingPosition.direction} is down ${pct}. The MD stops by your desk and glances at the screen. He doesn't say anything immediately. Then: "Is the thesis still intact — or are you hoping?" You know the difference matters.`
      return { ...card, body: dynamicBody }
    }
  }

  // Check for recent big win
  const lastTrade = closedTrades[closedTrades.length - 1]
  if (lastTrade && lastTrade.pnl > 500) {
    const card = MARKET_AWARE_CARDS.find(c => c.marketCondition === 'recent_big_win')
    if (card) return { ...card }
  }

  // Check for drawdown
  if (equity < peakEquity * 0.92) {
    const card = MARKET_AWARE_CARDS.find(c => c.marketCondition === 'drawdown')
    if (card) return { ...card }
  }

  // Check for OPEC-related condition
  if (variables.opec !== undefined && (variables.opec < 78 || variables.opec > 90)) {
    const card = MARKET_AWARE_CARDS.find(c => c.marketCondition === 'opec_elevated')
    if (card) return { ...card }
  }

  return null
}

// The desk review. Unlike a flavour card, this only fires when the player is
// actually holding a losing position on one of their desk's own commodities,
// and every branch changes something they feel on the next trade — the book,
// cash, or their standing with the MD. "Stand by it" schedules a real gamble:
// resolved against the market three days later (see resolveDeskReview in the
// store). Returns null when there's no losing desk position to review.
export function buildDeskReviewCard(state) {
  const pool = commodityPoolForFirm(state.firmId)
  const positions = state.positions || []
  let worst = null
  let worstPnl = 0
  for (const p of positions) {
    if (p.type === 'spread' || p.type === 'option') continue
    if (!pool.includes(p.commodityId)) continue
    const cur = state.prices?.[p.commodityId]
    if (!cur || !p.entryPrice) continue
    const move = (cur - p.entryPrice) / p.entryPrice
    const pnl = move * p.notional * (p.direction === 'long' ? 1 : -1)
    if (pnl < worstPnl) { worstPnl = pnl; worst = { p, move } }
  }
  if (!worst) return null

  const { p, move } = worst
  const com = p.commodityId
  const lossPct = (Math.abs(move) * 100).toFixed(1)
  const lossUsd = Math.abs(Math.round(worstPnl))
  const usd = n => (n >= 1000 ? `$${Math.round(n / 1000)}k` : `$${Math.round(n)}`)

  return {
    id: 'desk_review',
    deskReview: true,
    title: 'The MD would like a word',
    body: `The ${com} ${p.direction} is ${lossPct}% offside — ${usd(lossUsd)}, and it's his name on the Friday review. He wants the book clean by four, and he isn't asking. You've been through it again this morning and the trade still works.`,
    choices: [
      {
        label: 'Run it — back your view',
        effect: {
          deskReview: true,
          md: -1,
          log: 'Held. Told him it turns.',
          pending: { kind: 'deskReview', commodityId: com, direction: p.direction, days: 3 },
        },
      },
      {
        label: 'Take half off. Show willing.',
        effect: {
          deskReview: true,
          bookMult: 0.9,
          md: 1,
          log: 'Cut half. Kept the view.',
        },
      },
      {
        label: 'Flatten it. His desk, his call.',
        effect: {
          deskReview: true,
          md: 2,
          flag: { key: 'foldedUnderPressure', value: 1 },
          log: 'Flattened it. Not the hill.',
        },
      },
    ],
  }
}
