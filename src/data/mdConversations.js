// MD conversation templates — selected based on player performance metrics
// Each template has: id, trigger condition description, mdText (the MD's words),
// tone ('positive'|'neutral'|'concern'|'warning'), followUp (optional second message)

export const MD_CONVERSATION_TEMPLATES = [
  // --- WIN RATE BASED ---
  {
    id: 'high_winrate',
    tone: 'positive',
    triggerNote: 'Win rate > 65% over last 10 trades',
    mdText: (name, stats) => `${name}. Numbers are looking good. Win rate north of 65% tells me you\'re finding setups with positive expected value, not just trading for the sake of activity. The question I always ask at this point: is this skill or a favourable market? Run the same process in a ranging market and let me know if the edge holds. Don\'t get comfortable.`,
    followUp: 'Keep the position sizing disciplined. A good run is exactly when traders start taking on too much risk.'
  },
  {
    id: 'low_winrate',
    tone: 'concern',
    triggerNote: 'Win rate < 35% over last 10 trades',
    mdText: (name, stats) => `${name}. The win rate concerns me — below 35% over ten trades is a process issue, not a luck issue. I need you to think about three things before you put on another position: one, is your entry timing right, or are you too early? Two, are your stops too tight — getting clipped on normal noise? Three, are you trading the commodity you know best, or are you experimenting? Come back to me with answers.`,
    followUp: 'I\'m not pulling your limits yet. But I want to see what changes before next week.'
  },

  // --- COMPLIANCE BASED ---
  {
    id: 'clean_compliance',
    tone: 'positive',
    triggerNote: 'Zero compliance warnings, 30+ days played',
    mdText: (name, stats) => `I noticed your compliance record is clean. That matters more than most junior traders appreciate. The P&L gets you noticed. The compliance record keeps you here. In this business, the traders who last are the ones who treat the rules as part of the game, not obstacles to it. Keep it that way.`,
    followUp: null
  },
  {
    id: 'compliance_warning',
    tone: 'warning',
    triggerNote: 'complianceWarning >= 2',
    mdText: (name, stats) => `${name}. We need to talk about your compliance record. ${stats.complianceWarning} warning${stats.complianceWarning > 1 ? 's' : ''} is not nothing. I understand the pressure to perform, but I need you to understand something clearly: one formal infraction and the conversation we\'re having changes permanently. The regulator does not forgive. I need you to tell me exactly what happened and what you\'re changing. Today.`,
    followUp: 'I\'m flagging this to HR as a precaution. Not disciplinary — protective. For both of us.'
  },

  // --- SIZE / RISK BASED ---
  {
    id: 'oversized',
    tone: 'concern',
    triggerNote: 'Average position size > 30% of book',
    mdText: (name, stats) => `Your average position size is too large. At this stage of your career, concentration is the enemy. A 30% position going 10% against you is a 3% drawdown on your book — that\'s significant. I want to see position sizes come down. The P&L on individual trades matters less than the P&L over a portfolio. You can be right on a trade and still blow up the book if your sizing is wrong.`,
    followUp: 'I\'m not saying play small forever. I\'m saying earn the right to go big by being consistent first.'
  },
  {
    id: 'good_sizing',
    tone: 'positive',
    triggerNote: 'Average position size < 15% with positive P&L',
    mdText: (name, stats) => `Your sizing has been sensible. Positive P&L with controlled position sizes tells me you understand risk-adjusted returns, not just returns. That\'s the difference between a trader who lasts and one who doesn\'t. The market will test your conviction — when it does, I want to see you defend a well-reasoned position, not capitulate to noise.`,
    followUp: null
  },

  // --- RESEARCH / PROCESS BASED ---
  {
    id: 'good_research',
    tone: 'positive',
    triggerNote: 'researchHints.length > 10',
    mdText: (name, stats) => `I\'ve noticed you\'re using the research tools consistently. That\'s the right habit. In this game — and in the real markets — the edge comes from knowing something the consensus doesn\'t, or knowing something the consensus does and sizing it differently. The traders who outperform over time are the ones who do the work. Keep doing the work.`,
    followUp: null
  },
  {
    id: 'no_research',
    tone: 'concern',
    triggerNote: 'researchHints.length < 3 after 20 days',
    mdText: (name, stats) => `${name}, are you doing any research before you trade? I can\'t see evidence of it in the book. Every position should have a thesis — and that thesis should come from somewhere. Talk to the research desk. Use the fundamental data. I don\'t want to see positions on the book that are based on a feeling. This is not that kind of desk.`,
    followUp: null
  },

  // --- RANK SPECIFIC ---
  {
    id: 'intern_week1',
    tone: 'neutral',
    triggerNote: 'rank === intern AND daysPlayed 5-10',
    mdText: (name, stats) => `${name}. First week. I want to hear three things from you: what commodity are you watching, why, and what would make you change your view. That\'s it. I\'m not asking for a trade yet — I\'m asking for your reasoning process. When you can answer those three questions clearly and quickly, you\'re ready to put something on the book.`,
    followUp: 'The rest of the cohort is asking the same questions. What separates you is the quality of your answers.'
  },
  {
    id: 'approaching_promotion',
    tone: 'positive',
    triggerNote: 'progressToNext > 0.8',
    mdText: (name, stats) => `The numbers are where they need to be for the next step. I\'m watching two more things before I sign off: consistency over the next two weeks, and how you handle the next adverse move in your book. Anyone can look good in a bull market. The promotion goes to the trader who I know will handle the bad days correctly. Show me that.`,
    followUp: null
  },

  // --- GENERAL WEEKLY CHECK-INS (rotate through these when no specific trigger) ---
  {
    id: 'general_1',
    tone: 'neutral',
    triggerNote: 'default',
    mdText: (name, stats) => `Weekly check-in. Tell me what you\'re seeing. What\'s the most interesting setup in your book right now, and what\'s your exit thesis — both directions? I want the trade as you\'d present it to a client, not a colleague. Thirty seconds. Go.`,
    followUp: 'Write it down before you walk out. The ones who write it down are the ones who improve.'
  },
  {
    id: 'general_2',
    tone: 'neutral',
    triggerNote: 'default',
    mdText: (name, stats) => `What did the market teach you this week that wasn\'t in the brief? Every week has at least one moment where the price action tells you something the data doesn\'t. Did you catch it? Did you trade it? If you didn\'t notice it — why not? That\'s the question I want you sitting with over the weekend.`,
    followUp: null
  },
  {
    id: 'general_3',
    tone: 'neutral',
    triggerNote: 'default',
    mdText: (name, stats) => `Here\'s my weekly observation: you\'re ${stats.daysPlayed} days into the desk. Most traders at this point know what they\'re good at and what they\'re not. Do you? I\'m not asking for false modesty — I want a clear-eyed view. The self-awareness at this stage predicts the career more than anything else.`,
    followUp: null
  }
]

// Select the most relevant conversation for the current state
export function selectMDConversation(state) {
  const ct = state.closedTrades || []
  const last10 = ct.slice(-10)
  const winRate = last10.length > 0 ? last10.filter(t => t.pnl > 0).length / last10.length : null
  const avgSize = ct.length > 0 ? ct.reduce((s, t) => s + (t.sizePct || 10), 0) / ct.length : 10

  // Priority-ordered selection
  if ((state.flags?.complianceWarning || 0) >= 2) return MD_CONVERSATION_TEMPLATES.find(t => t.id === 'compliance_warning')
  if (state.rank === 'intern' && state.daysPlayed >= 5 && state.daysPlayed <= 10) return MD_CONVERSATION_TEMPLATES.find(t => t.id === 'intern_week1')
  if (winRate !== null && winRate > 0.65 && last10.length >= 5) return MD_CONVERSATION_TEMPLATES.find(t => t.id === 'high_winrate')
  if (winRate !== null && winRate < 0.35 && last10.length >= 5) return MD_CONVERSATION_TEMPLATES.find(t => t.id === 'low_winrate')
  if ((state.researchHints || []).length < 3 && state.daysPlayed > 20) return MD_CONVERSATION_TEMPLATES.find(t => t.id === 'no_research')
  if ((state.researchHints || []).length > 10) return MD_CONVERSATION_TEMPLATES.find(t => t.id === 'good_research')
  if (avgSize > 30 && ct.length > 3) return MD_CONVERSATION_TEMPLATES.find(t => t.id === 'oversized')

  // Default: rotate through general check-ins
  const generals = MD_CONVERSATION_TEMPLATES.filter(t => t.tone === 'neutral' && t.id.startsWith('general'))
  return generals[Math.floor(state.daysPlayed / 7) % generals.length]
}
