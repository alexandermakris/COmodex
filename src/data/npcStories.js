// NPC Relationship Storylines — multi-chapter story arcs with branching choices.
// Each arc has a trigger condition, 4 chapters, and choice-based outcomes that
// affect stats and MD relationships.

export const NPC_STORY_TEMPLATES = [
  {
    id: 'md_test',
    npcId: 'md',
    npcName: 'James Fletcher',   // overridden by city-specific MD name
    npcRole: 'Managing Director',
    triggerRank: 'analyst',      // unlocks at this rank
    chapters: [
      {
        title: 'The First Test',
        body: "Fletcher calls you into his office. He's been watching your book — specifically, a position you held through a drawdown last week that eventually recovered. 'Most juniors would have cut that,' he says. 'Why didn't you?' He's testing whether your conviction was grounded or reckless.",
        choices: [
          { id: 'thesis', label: "Walk him through my original thesis — the fundamentals hadn't changed", outcome: 'positive', statDelta: { decision: 2 }, mdRelDelta: 1 },
          { id: 'honest', label: "Admit I was nervous but the position size was within my risk limits", outcome: 'neutral', statDelta: { risk: 1 }, mdRelDelta: 0 },
          { id: 'bluff',  label: "Tell him I always had a plan — even if I was improvising", outcome: 'negative', statDelta: { decision: -1 }, mdRelDelta: -1 },
        ],
      },
      {
        title: 'The Opportunity',
        body: "Fletcher stops by your desk before market open. He's heard a reliable contact mention unusual buying in crude options — the kind of thing that precedes a move. 'I'm not telling you what to do,' he says. 'But I wanted you to know.' The information is ambiguous — it could be legitimate flow, or it could be MNPI.",
        choices: [
          { id: 'pass',   label: "Thank him and pass — I don't trade on information I can't verify", outcome: 'positive', statDelta: { decision: 3 }, mdRelDelta: 2 },
          { id: 'small',  label: "Put on a small position — the size stays within discretion", outcome: 'neutral', statDelta: { risk: -1 }, mdRelDelta: 0 },
          { id: 'full',   label: "Go full size — Fletcher wouldn't tell me if it wasn't solid", outcome: 'negative', statDelta: { decision: -2, risk: -2 }, mdRelDelta: -2 },
        ],
      },
      {
        title: 'The Quiet Conversation',
        body: "After a difficult month on the desk, Fletcher asks you to stay behind after the morning meeting. 'The numbers aren't where they need to be,' he says quietly. 'But I've seen worse. What I care about is whether you understand why.' He's deciding whether to back you or manage you out.",
        choices: [
          { id: 'own_it', label: "Own the mistakes — walk him through what I got wrong and what changes", outcome: 'positive', statDelta: { decision: 2, knowledge: 3 }, mdRelDelta: 3 },
          { id: 'market', label: "Explain the market conditions — the setup was sound, execution was off", outcome: 'neutral', statDelta: { knowledge: 1 }, mdRelDelta: 0 },
          { id: 'defend', label: "Push back — the P&L doesn't reflect the quality of the process", outcome: 'negative', statDelta: { decision: -1 }, mdRelDelta: -2 },
        ],
      },
      {
        title: 'The Endorsement',
        body: "Fletcher calls you in again — this time with a different energy. 'The head of the Singapore desk is looking for someone. I told them to talk to you.' He pauses. 'That's not something I do lightly. Don't embarrass me.' The arc has resolved — your relationship with Fletcher has defined your standing at the firm.",
        choices: [
          { id: 'grateful', label: "Thank him sincerely — this means a great deal", outcome: 'positive', statDelta: { decision: 2 }, mdRelDelta: 2 },
          { id: 'business', label: "Acknowledge it professionally — focus on delivering", outcome: 'neutral', statDelta: {}, mdRelDelta: 1 },
        ],
      },
    ],
  },
  {
    id: 'mentor_arc',
    npcId: 'mentor',
    npcName: 'Claire Müller',
    npcRole: 'Senior Trader',
    triggerRank: 'graduate',
    chapters: [
      {
        title: 'The Offer',
        body: "Claire Müller, the desk's most seasoned trader, sits down across from you during a quiet afternoon. 'I've watched you. You work hard but you're still trading on instinct.' She offers to run informal sessions — what she calls 'post-mortems that actually teach something.' You'd need to commit time and transparency about your book.",
        choices: [
          { id: 'accept',  label: "Accept immediately — this is exactly what I need", outcome: 'positive', statDelta: { knowledge: 3 }, mdRelDelta: 1 },
          { id: 'cautious', label: "Accept with conditions — my book stays private outside the analysis", outcome: 'neutral', statDelta: { knowledge: 1 }, mdRelDelta: 0 },
          { id: 'decline', label: "Decline politely — I prefer to develop my own approach", outcome: 'neutral', statDelta: { decision: 1 }, mdRelDelta: 0 },
        ],
      },
      {
        title: 'The Hard Lesson',
        body: "In your second session, Claire systematically dismantles a trade you were proud of. 'You got the direction right but you sized wrong, entered too early, and exited too late. You made money on luck.' It stings — but she's right on every point.",
        choices: [
          { id: 'absorb', label: "Take the feedback without defending — she's right and I know it", outcome: 'positive', statDelta: { decision: 3, knowledge: 2 }, mdRelDelta: 1 },
          { id: 'partial', label: "Accept some of it but push back on the sizing critique", outcome: 'neutral', statDelta: { decision: 1 }, mdRelDelta: 0 },
          { id: 'resist',  label: "Defend the trade — the outcome justifies the process", outcome: 'negative', statDelta: { decision: -2 }, mdRelDelta: -1 },
        ],
      },
      {
        title: 'The Breakthrough',
        body: "You bring Claire a trade idea you've been building for a week — fully written up, with thesis, sizing logic, and exit conditions. She reads it quietly. Then: 'This is good work. Not perfect, but good.' For the first time, she doesn't tear it apart. She refines it.",
        choices: [
          { id: 'collaborate', label: "Work with her to refine the trade — take it on together", outcome: 'positive', statDelta: { decision: 3, knowledge: 3 }, mdRelDelta: 2 },
          { id: 'solo',        label: "Thank her and execute it independently — I want this one to be mine", outcome: 'neutral', statDelta: { decision: 2 }, mdRelDelta: 0 },
        ],
      },
      {
        title: 'The Handover',
        body: "Claire tells you she's leaving for a fund role in Zurich. 'You don't need me anymore. What I'll tell you: stay patient. Your biggest mistakes will come when you're overconfident, not when you're uncertain.' She leaves you with a handwritten framework she's used for 20 years.",
        choices: [
          { id: 'honour', label: "Promise to use the framework — and mean it", outcome: 'positive', statDelta: { risk: 3, knowledge: 5 }, mdRelDelta: 1 },
          { id: 'thanks', label: "Thank her warmly and wish her well", outcome: 'neutral', statDelta: { knowledge: 2 }, mdRelDelta: 1 },
        ],
      },
    ],
  },
  {
    id: 'rival_arc',
    npcId: 'rival',
    npcName: 'Marcus Webb',
    npcRole: 'Competitor — Rival Firm',
    triggerRank: 'junior',
    chapters: [
      {
        title: 'The Introduction',
        body: "At a commodity industry dinner, you end up seated next to Marcus Webb — a trader at Harrow & Fox who's been mentioned in the same breath as you at every firm event for two years. He's charming, well-connected, and seems to know what you had for lunch. He mentions, casually, that his book is up 38% this year.",
        choices: [
          { id: 'engage',   label: "Engage — compare notes on the current macro environment", outcome: 'positive', statDelta: { knowledge: 2 }, mdRelDelta: 0 },
          { id: 'compete',  label: "Match his energy — let him know your numbers aren't far behind", outcome: 'neutral', statDelta: { decision: 1 }, mdRelDelta: 0 },
          { id: 'reserved', label: "Stay measured — keep the conversation shallow", outcome: 'neutral', statDelta: { risk: 1 }, mdRelDelta: 0 },
        ],
      },
      {
        title: 'The Tip',
        body: "Webb texts you: 'Heard something on Copper. If you're positioned, you might want to check your size.' It could be genuine. It could be market manipulation. It could be a test. He's watching to see what you do with it.",
        choices: [
          { id: 'ignore',  label: "Ignore it completely — I don't trade on vague tips from rivals", outcome: 'positive', statDelta: { decision: 2, risk: 1 }, mdRelDelta: 1 },
          { id: 'research', label: "Do my own research on Copper before deciding anything", outcome: 'neutral', statDelta: { knowledge: 2 }, mdRelDelta: 0 },
          { id: 'act',      label: "Adjust my copper exposure based on the tip", outcome: 'negative', statDelta: { decision: -2 }, mdRelDelta: 0 },
        ],
      },
      {
        title: 'The Confrontation',
        body: "Webb publishes a research note — under his firm's letterhead — that is almost word-for-word a trade idea you shared with him privately over drinks three months ago. He's positioned ahead of it. Your MD has seen it too.",
        choices: [
          { id: 'escalate', label: "Report it through proper channels — this is potential front-running", outcome: 'positive', statDelta: { decision: 3 }, mdRelDelta: 2 },
          { id: 'confront', label: "Call Webb directly and make clear he's crossed a line", outcome: 'neutral', statDelta: { decision: 1 }, mdRelDelta: 0 },
          { id: 'absorb',   label: "Let it go — fighting it makes you look small", outcome: 'neutral', statDelta: { risk: 1 }, mdRelDelta: -1 },
        ],
      },
      {
        title: 'The Long Game',
        body: "Two years later, Webb calls you. He's starting his own fund and wants you as a partner. Whatever happened between you — he's never forgotten who you are as a trader. The call is surprisingly genuine.",
        choices: [
          { id: 'consider', label: "Tell him you'll think about it — it's a significant offer", outcome: 'positive', statDelta: { decision: 2 }, mdRelDelta: 0 },
          { id: 'decline',  label: "Decline firmly but professionally — your path is here", outcome: 'positive', statDelta: { risk: 2 }, mdRelDelta: 1 },
        ],
      },
    ],
  },
]

/**
 * Get the NPC story to trigger for the current state.
 * Returns a story template or null.
 */
export function rollNPCStory(state) {
  if (state.activeNPCStory && !state.activeNPCStory.resolved) return null

  const RANK_ORDER = ['intern', 'graduate', 'analyst', 'junior', 'trader', 'senior', 'vp', 'partner']
  const playerTier = RANK_ORDER.indexOf(state.rank)
  const completed = state.completedNPCStories || []

  const eligible = NPC_STORY_TEMPLATES.filter(s => {
    const triggerTier = RANK_ORDER.indexOf(s.triggerRank)
    return playerTier >= triggerTier && !completed.includes(s.id)
  })

  if (eligible.length === 0) return null
  return eligible[0]  // trigger the first eligible story not yet seen
}

/**
 * Apply a choice to the active NPC story. Returns the updated story state.
 */
export function applyNPCChoice(story, choiceId) {
  const chapter = story.chapter
  const choice = chapter.choices.find(c => c.id === choiceId)
  if (!choice) return story

  const nextChapterIndex = story.currentChapter + 1
  const isLast = nextChapterIndex >= story.totalChapters

  return {
    ...story,
    currentChapter: isLast ? story.currentChapter : nextChapterIndex,
    chapter: isLast ? chapter : story.chapters[nextChapterIndex],
    resolved: isLast,
    lastChoice: choice,
    statDelta: choice.statDelta || {},
    mdRelDelta: choice.mdRelDelta || 0,
  }
}
