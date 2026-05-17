// Career life events — rare, once-per-run arcs that fire 3-5 times across a
// full Career. Each event is a multi-choice card with real consequences on
// stats, prestige, relationships, cash, or trajectory.
//
// Picked by the careerEventEngine with a low daily probability and a cooldown
// gate so they feel like punctuation, not weather.
//
// Outcome fields supported (in addition to standard career-event outcomes):
//   reputation         — desk/street reputation, -10..+10
//   wellbeing          — wellbeing meter delta
//   careerSat          — careerSatisfaction delta
//   relationshipDeltas — { [characterId]: delta } applied to characterRelationships
//   triggerSabbatical  — boolean, forces a sabbatical
//   firmCollapse       — boolean, marks the firm as collapsed
//   forceFirmChange    — boolean, the player should move firms after this card

export const CAREER_LIFE_EVENTS = [

  {
    id: 'life_mentor_scandal',
    category: 'LIFE',
    characters: ['james'],
    once: true,
    minDay: 60,
    text:
      "FT splash, 6:47am: James — the only mentor you ever trusted on this desk — is named in an SEC filing for trading ahead of a Saudi inventory leak. By 8am his name is everywhere. By 9am his lawyer has called you twice.",
    choices: [
      {
        label: 'Testify against him. Cooperate fully.',
        outcome: {
          decision: +1,
          reputation: -2,
          careerSat: -10,
          relationshipDeltas: { james: -8, kevin: +2 },
          note: "You give the SDNY a clean statement. The desk goes quiet around you for two weeks. Compliance loves you. You don't sleep well."
        }
      },
      {
        label: 'Refuse to comment. Stay neutral.',
        outcome: {
          reputation: -1,
          relationshipDeltas: { james: -1, kevin: -1 },
          note: "You give a one-line statement: 'I have no view on the matter.' Both sides read it as betrayal. You sit between two empty chairs."
        }
      },
      {
        label: "Leak the evidence that exonerates him.",
        outcome: {
          risk: +2,
          reputation: +3,
          relationshipDeltas: { james: +6, kevin: -3 },
          careerSat: +5,
          note: "An anonymous source — fine, you — sends a Bloomberg journalist the storage report that proves the data was already public. James calls. He doesn't say thank you. He doesn't need to."
        }
      }
    ]
  },

  {
    id: 'life_insider_tip',
    category: 'LIFE',
    once: true,
    minDay: 20,
    text:
      "A contact you met at a Vienna conference last winter sends you a Signal message: 'OPEC announcing surprise cut tomorrow 09:30 CET. Trust me.' He works inside the secretariat. This is not allowed to be in your phone.",
    choices: [
      {
        label: 'Take the trade. Size it carefully so nobody notices.',
        outcome: {
          cash: +25_000,
          risk: +3,
          decision: -1,
          reputation: -1,
          careerSat: -5,
          note: "Crude rips $4 at 09:31. You book the win. For three months you check every morning to see if compliance has emailed. They haven't. Yet."
        }
      },
      {
        label: 'Delete the message. Pretend you never saw it.',
        outcome: {
          decision: +2,
          careerSat: +3,
          note: "You delete and block. Crude rips $4 anyway. You watch it on screen with the strange satisfaction of someone who chose to be poor and right."
        }
      },
      {
        label: 'Report him to compliance.',
        outcome: {
          knowledge: +1,
          reputation: +4,
          relationshipDeltas: { kevin: +3 },
          note: "Compliance opens a file. Three weeks later your contact's number stops working. Kevin stops by your desk: 'Heard about that. Good.' He means it."
        }
      }
    ]
  },

  {
    id: 'life_burnout_sabbatical',
    category: 'LIFE',
    once: true,
    minDay: 30,
    trigger: { condition: 'wellbeing_low', threshold: 18 },
    text:
      "You stare at your screen for the third time this morning and realise you can't remember opening any of the tabs. Your hands won't stop shaking. HR has emailed twice this week. Kevin walks over: 'Take thirty days. Doctor's orders, not mine.'",
    choices: [
      {
        label: 'Take the sabbatical. Switch off completely.',
        outcome: {
          energy: +40,
          wellbeing: +25,
          careerSat: +10,
          triggerSabbatical: true,
          note: "You lock the laptop in a drawer. Day three you sleep ten hours. Day fifteen you start running again. You come back lighter."
        }
      },
      {
        label: 'Accept the time but check in daily. You can\'t fully disconnect.',
        outcome: {
          energy: +15,
          wellbeing: +8,
          knowledge: +1,
          triggerSabbatical: true,
          note: "You read the desk's daily notes from a beach in Crete. You return to work with the same problems and a tan. It is what it is."
        }
      }
    ]
  },

  {
    id: 'life_big_poach',
    category: 'LIFE',
    once: true,
    minDay: 90,
    text:
      "A headhunter for a rival firm sits across from you at a Soho House table. The number on the cocktail napkin is 3x your salary. Plus equity. Plus relocation. He slides his card across: 'Decision in 72 hours.'",
    choices: [
      {
        label: "Take it. Pack the desk on Friday.",
        outcome: {
          cash: +75_000,
          reputation: +2,
          careerSat: +8,
          relationshipDeltas: { kevin: -4, james: -2 },
          forceFirmChange: true,
          note: "Monday you're at a new desk with a new screen and a slightly better view. The number lands in your account within a week. Your old colleagues stop replying to texts within a month."
        }
      },
      {
        label: 'Counter-offer your firm. Use it as leverage.',
        outcome: {
          cash: +15_000,
          decision: +2,
          relationshipDeltas: { kevin: -1 },
          note: "Kevin matches 60% of the offer with vesting at three years. You stay. He never quite trusts you the same way again, but the cheque clears."
        }
      },
      {
        label: 'Decline. The relationships here matter.',
        outcome: {
          careerSat: +5,
          reputation: +1,
          relationshipDeltas: { kevin: +4, james: +3 },
          note: "You tell him no, in person, on the same napkin. Kevin hears about it within a week from someone neither of you trust. He stops by: 'Thank you.' One word. He means it."
        }
      }
    ]
  },

  {
    id: 'life_firm_collapse',
    category: 'LIFE',
    once: true,
    minDay: 200,
    text:
      "Reuters at 6:14pm: your firm has filed Chapter 11 protection. The CFO is on TV stammering through a statement. Your seat is fine until Friday. After that, nobody knows.",
    choices: [
      {
        label: 'Jump to a rival. Phone every contact tonight.',
        outcome: {
          cash: +20_000,
          decision: +1,
          reputation: +1,
          relationshipDeltas: { kevin: -2 },
          forceFirmChange: true,
          firmCollapse: true,
          note: "By 11pm you have three offers. By Sunday you've accepted one. Monday you walk in with a new pass. The whole thing took 96 hours."
        }
      },
      {
        label: 'Ride it out. Help wind the book down with dignity.',
        outcome: {
          careerSat: +8,
          reputation: +3,
          relationshipDeltas: { kevin: +3, james: +2 },
          firmCollapse: true,
          note: "You spend six weeks unwinding positions and writing letters to clients. Two of them follow you to your next firm. Reputationally, this was the right move."
        }
      },
      {
        label: 'Found your own. Take the best clients with you.',
        outcome: {
          cash: -50_000,
          risk: +4,
          decision: +2,
          reputation: +2,
          careerSat: +15,
          firmCollapse: true,
          note: "You sign a lease on three desks in Mayfair on Saturday. Two former clients sign LOIs by Monday. Your name is on the door. Sleep becomes optional."
        }
      }
    ]
  },

  {
    id: 'life_compliance_inquiry',
    category: 'LIFE',
    once: true,
    minDay: 120,
    text:
      "An FCA officer arrives at reception at 9:02am and asks for you by name. She has a folder. The folder is thick. She wants to talk about a copper trade you made eleven months ago that you, frankly, don't remember well.",
    choices: [
      {
        label: 'Full cooperation. Hand over everything.',
        outcome: {
          decision: +1,
          reputation: +2,
          relationshipDeltas: { kevin: +1 },
          note: "Three weeks of interviews. They find nothing because there was nothing. You're tired but clean. The folder gets thinner each visit."
        }
      },
      {
        label: 'Lawyer up. Say nothing without counsel.',
        outcome: {
          cash: -15_000,
          decision: +2,
          risk: +1,
          note: "Your barrister charges £800 an hour. The inquiry lasts four months. You're cleared. The legal bill is the actual cost."
        }
      },
      {
        label: 'Stonewall. Volunteer nothing. Make them work.',
        outcome: {
          risk: +3,
          reputation: -3,
          relationshipDeltas: { kevin: -3 },
          careerSat: -8,
          note: "The inquiry escalates. They subpoena your phone. You're cleared in the end but compliance flags your name on every blotter for two years."
        }
      }
    ]
  },

  {
    id: 'life_bloomberg_profile',
    category: 'LIFE',
    once: true,
    minDay: 150,
    minRank: 'trader',
    text:
      "A Bloomberg Markets journalist wants to profile you. 4000 words. Photographer. She says 'rising star of the commodities floor' twice in the email, both times in quotes. It's flattering. It's also a target on your back.",
    choices: [
      {
        label: 'Sit for it. Tell your story.',
        outcome: {
          reputation: +5,
          careerSat: +8,
          relationshipDeltas: { 'marcus_webb': -3 },
          note: "The piece runs three months later. The photo is good. Kevin emails to say 'careful what you wish for.' Two former mentors text you. Marcus Webb says nothing for a week."
        }
      },
      {
        label: 'Decline politely. Stay below the radar.',
        outcome: {
          decision: +2,
          careerSat: +2,
          note: "She runs the piece anyway, with two paragraphs of speculation and no quote from you. The desk respects the discipline. Compliance respects it more."
        }
      },
      {
        label: 'Brief a friendlier journalist on the same beat instead.',
        outcome: {
          knowledge: +1,
          reputation: +3,
          decision: +1,
          note: "A different reporter at Reuters runs a shorter, kinder piece a month later. You control the framing. Bloomberg drops the original story."
        }
      }
    ]
  },

  {
    id: 'life_tell_all_book',
    category: 'LIFE',
    once: true,
    minDay: 180,
    text:
      "A junior who was fired two years ago has a book deal. The working title is 'Inside the Desk'. Your name appears, allegedly, in three chapters. You have not been asked for comment.",
    choices: [
      {
        label: 'Send a legal letter. Threaten an injunction.',
        outcome: {
          cash: -8_000,
          reputation: -2,
          risk: +1,
          note: "The publisher waters down the chapters. Your name still appears, but the worst lines are gone. You're invoiced for £8,000 and three weeks of distraction."
        }
      },
      {
        label: 'Buy them off. Quiet settlement, NDA.',
        outcome: {
          cash: -40_000,
          reputation: +1,
          decision: -1,
          relationshipDeltas: { kevin: -2 },
          note: "The book is rewritten. Your name disappears. The £40k clears in a single transfer. You wonder if other firms will hear. (They will.)"
        }
      },
      {
        label: "Let it run. The book is half-true and nobody reads memoirs anymore.",
        outcome: {
          careerSat: +3,
          decision: +2,
          note: "It comes out in October. It sells 3,400 copies. Two people on the desk read it. One of them says 'you come out of it OK, actually.' He's not wrong."
        }
      }
    ]
  }
]

export const CAREER_LIFE_EVENT_IDS = new Set(CAREER_LIFE_EVENTS.map(e => e.id))

export function isLifeEvent(eventId) {
  return CAREER_LIFE_EVENT_IDS.has(eventId)
}
