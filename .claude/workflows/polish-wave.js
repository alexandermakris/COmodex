export const meta = {
  name: 'polish-wave',
  description: 'One wave of Direction-A visual polish: Fable audits and briefs, builders implement in isolated worktrees, Fable critiques harshly, one rework round, report.',
  whenToUse: 'When the operator says to run a polish wave. Each run ships a small batch of surfaces to review-ready branches; re-run per wave.',
  phases: [
    { title: 'Audit', detail: 'Fable ranks surfaces, writes builder briefs', model: 'fable' },
    { title: 'Build', detail: 'one builder per surface, isolated worktrees' },
    { title: 'Critique', detail: 'Fable rejects anything sub-premium', model: 'fable' },
    { title: 'Rework', detail: 'one rework round for rejected surfaces' },
  ],
}

// ── Tunables (override via args) ────────────────────────────────────────────
// args: { waveSize?: number, surfaces?: string[], reworkModel?: string }
const WAVE = (args && args.waveSize) || 3

// Default candidate pool — the demo-path surfaces a first-time player or a
// sponsor actually sees, in rough order of exposure. The audit picks WAVE of
// these (or of args.surfaces if provided) by impact-per-effort.
const CANDIDATES = (args && args.surfaces) || [
  'AuthScreen (src/components/auth/AuthScreen.jsx) — the front door',
  'MainMenu (src/components/MainMenu.jsx) — three doors + profile card',
  'StatsPage hero (src/components/StatsPage.jsx) — equity hero + KPI tiles',
  'MarketsPage + PriceChart (src/components/MarketsPage.jsx, src/components/PriceChart.jsx) — the chart is the product',
  'DailyLoop morning brief (src/components/DailyLoop.jsx, brief section only) — the core loop frame',
  'RunSetup (src/components/RunSetup.jsx) — archetype cards still use emoji',
  'CompetitionsLanding (src/modes/competitions/CompetitionsLanding.jsx) — scenario cards',
  'ObjectivesPage (src/components/ObjectivesPage.jsx) — the S1 honesty surface',
]

// ── Shared prompt fragments ─────────────────────────────────────────────────
const GROUND_RULES = `
Ground rules (binding):
- Read CLAUDE.md and docs/design/VISUAL_DIRECTION.md IN FULL before anything else.
- Direction A only: refine within the existing React/Tailwind/Canvas stack.
- Tokens only (src/styles/tokens.js, tailwind.config.js). New raw hex = reject.
- UI files only. Never touch src/engine/ or src/state/store.jsx — if the
  polish seems to need an engine change, punt and record it as a note.
- The honesty rule: never add a visual promise the engine doesn't keep.
- No emoji as UI. No console.log/debugger. No new dependencies.
- Never push, never merge, never touch the main branch.`

const AUDIT_SCHEMA = {
  type: 'object',
  required: ['briefs'],
  properties: {
    briefs: {
      type: 'array',
      items: {
        type: 'object',
        required: ['surface', 'slug', 'files', 'gaps', 'brief'],
        properties: {
          surface: { type: 'string', description: 'human name of the surface' },
          slug: { type: 'string', description: 'kebab-case id, used in branch name polish/<slug>' },
          files: { type: 'array', items: { type: 'string' }, description: 'repo-relative files to touch' },
          gaps: { type: 'array', items: { type: 'string' }, description: 'specific deviations from VISUAL_DIRECTION.md, cited to the current code' },
          brief: { type: 'string', description: 'the builder brief: exact moves to make, in Direction-A vocabulary' },
          hard: { type: 'boolean', description: 'true if this needs the strongest builder model' },
        },
      },
    },
    notes: { type: 'string', description: 'anything punted (engine-coupled polish, cross-surface debt) for the operator' },
  },
}

const BUILD_SCHEMA = {
  type: 'object',
  required: ['branch', 'summary', 'filesTouched', 'caveats'],
  properties: {
    branch: { type: 'string', description: 'the polish/<slug> branch the work is committed on' },
    summary: { type: 'string', description: 'what changed, in terms of the brief' },
    filesTouched: { type: 'array', items: { type: 'string' } },
    caveats: { type: 'string', description: 'anything unverified (e.g. no npm install in worktree) or intentionally skipped' },
  },
}

const VERDICT_SCHEMA = {
  type: 'object',
  required: ['verdict', 'score', 'blockers', 'requiredChanges'],
  properties: {
    verdict: { type: 'string', enum: ['ship', 'rework', 'kill'] },
    score: { type: 'number', description: '0-10, where 8+ is required for ship' },
    blockers: { type: 'array', items: { type: 'string' }, description: 'reject reasons, each cited to a file/line in the diff' },
    requiredChanges: { type: 'array', items: { type: 'string' }, description: 'exact changes that would flip this to ship' },
    praise: { type: 'string', description: 'what genuinely works, if anything' },
  },
}

function buildPrompt(b) {
  return `You are a builder on COmodex working ONE visual-polish task in an
isolated git worktree.
${GROUND_RULES}

Task — surface: ${b.surface}
Files in scope: ${b.files.join(', ')}
Documented gaps to close:
${b.gaps.map((g) => `- ${g}`).join('\n')}

Brief from the design lead:
${b.brief}

Protocol:
1. Read the current implementation of every in-scope file first.
2. Create a branch: git checkout -b polish/${b.slug}
3. Implement the brief narrowly — in-scope files only, smallest diff that
   genuinely lands the direction. Match existing code idiom.
4. Self-review the full git diff against VISUAL_DIRECTION.md's banned-tells
   list before committing.
5. Commit once: "polish(${b.slug}): <what changed> (direction A)".
   Do NOT push. Do NOT merge. Do NOT touch main.
6. Note in caveats that npm test/build were not run here (no node_modules
   in the worktree) — integration verifies. If you changed any file with
   logic in it, say so explicitly.
Return the structured result.`
}

function critiquePrompt(b, built, isRecheck) {
  return `You are the harshest design critic on COmodex — the final gate
before a polish branch reaches the operator. Your default is REJECT; a
"ship" verdict means you would sign this diff in a paid design review of a
six-figure product. Do not grade on effort. ${isRecheck ? 'This is a RE-CHECK after one rework round: the verdict you give now is final — ship or kill, no further rework.' : ''}
${GROUND_RULES}

Surface: ${b.surface}
Branch to review: ${built.branch} (worktree branches share refs — inspect it
from this repo directly, read-only):
  git diff main...${built.branch}
  git show ${built.branch} --stat
Builder's summary: ${built.summary}
Builder's caveats: ${built.caveats}
The original brief:
${b.brief}

Judge, in order:
1. Direction fidelity — does the diff actually land the brief's moves, or
   gesture at them? Compare against docs/design/VISUAL_DIRECTION.md.
2. Banned tells — scan the diff for every item on the banned list (raw hex,
   emoji, radius soup, motion noise, promise-inflation). Grep, don't skim.
3. Honesty rule — nothing visual may imply an unwired mechanic.
4. Scope — only in-scope UI files touched; any engine/store edit is an
   automatic kill.
5. Regression risk — imports still valid, props still passed, no component
   API changed without updating callers.
6. Taste — the hard one: does this read premium and considered, or like
   default AI output? Uniform prettiness is not premium. If you can't tell
   it apart from a template, it isn't an 8.
Score 0-10. Ship requires 8+. Cite every blocker to a file/line.`
}

function reworkPrompt(r) {
  return `You are the rework builder on COmodex. A polish branch was rejected
by the design critic; you get ONE round to fix it. Work in your isolated
worktree.
${GROUND_RULES}

Surface: ${r.b.surface}
Original brief:
${r.b.brief}
Rejected branch: ${r.built.branch} — start from it:
  git checkout ${r.built.branch} && git checkout -b polish/${r.b.slug}-r2
Critic's blockers (fix every one):
${r.v.blockers.map((x) => `- ${x}`).join('\n')}
Critic's required changes (do exactly these):
${r.v.requiredChanges.map((x) => `- ${x}`).join('\n')}

Commit once on polish/${r.b.slug}-r2: "polish(${r.b.slug}): rework — <what changed>".
Do NOT push or merge. Return the structured result with the new branch name.`
}

// ── Phase 1: audit ──────────────────────────────────────────────────────────
phase('Audit')
log(`Auditing ${CANDIDATES.length} candidate surfaces, selecting ${WAVE}`)
const audit = await agent(
  `You are the design lead ("operator") for COmodex's Direction-A polish
program. Your job this run: pick the ${WAVE} surfaces where polish buys the
most, and write builder briefs so specific that a builder who has never seen
this conversation ships the right thing.
${GROUND_RULES}

Candidate surfaces (pick ${WAVE} by impact-per-effort — favor what a
first-time player or sponsor sees first):
${CANDIDATES.map((c) => `- ${c}`).join('\n')}

For each pick: read the CURRENT code of its files, list concrete gaps versus
docs/design/VISUAL_DIRECTION.md (cite what the code does today), and write
the brief in Direction-A vocabulary (ambient glow, gradient-fill chart, serif
hero numeral, hairline discipline...). Mark hard:true only where the surface
is large or structurally tricky. Give each pick a kebab-case slug.
Also maintain docs/design/POLISH_BACKLOG.md: create or update it with a
table of all candidates, their status (this-wave / pending / shipped), and
today's picks. Keep it short.`,
  { model: 'fable', phase: 'Audit', schema: AUDIT_SCHEMA },
)

if (!audit || !audit.briefs || audit.briefs.length === 0) {
  return { error: 'audit produced no briefs', audit }
}
const briefs = audit.briefs.slice(0, WAVE)
log(`Briefs: ${briefs.map((b) => b.slug).join(', ')}`)

// ── Phases 2-4: build → critique → (rework → final check), per surface ─────
// pipeline: each surface flows independently; no cross-surface barrier.
const results = await pipeline(
  briefs,
  (b) =>
    agent(buildPrompt(b), {
      label: `build:${b.slug}`,
      phase: 'Build',
      model: b.hard ? 'opus' : 'sonnet',
      isolation: 'worktree',
      schema: BUILD_SCHEMA,
    }),
  (built, b) =>
    built &&
    agent(critiquePrompt(b, built, false), {
      label: `critique:${b.slug}`,
      phase: 'Critique',
      model: 'fable',
      effort: 'high',
      schema: VERDICT_SCHEMA,
    }).then((v) => ({ b, built, v })),
  async (r) => {
    if (!r) return null
    if (r.v.verdict !== 'rework') return { ...r, reworked: false }
    const rebuilt = await agent(reworkPrompt(r), {
      label: `rework:${r.b.slug}`,
      phase: 'Rework',
      model: (args && args.reworkModel) || 'opus',
      isolation: 'worktree',
      schema: BUILD_SCHEMA,
    })
    if (!rebuilt) return { ...r, reworked: true, v: { ...r.v, verdict: 'kill', blockers: [...r.v.blockers, 'rework agent failed'] } }
    const v2 = await agent(critiquePrompt(r.b, rebuilt, true), {
      label: `recheck:${r.b.slug}`,
      phase: 'Rework',
      model: 'fable',
      effort: 'high',
      schema: VERDICT_SCHEMA,
    })
    return { b: r.b, built: rebuilt, v: v2 || { verdict: 'kill', score: 0, blockers: ['recheck failed'], requiredChanges: [] }, reworked: true }
  },
)

// ── Assemble the wave report (no agent needed) ──────────────────────────────
const done = results.filter(Boolean)
const shipped = done.filter((r) => r.v.verdict === 'ship')
const killed = done.filter((r) => r.v.verdict !== 'ship')

return {
  wave: {
    briefed: briefs.map((b) => b.slug),
    auditNotes: audit.notes || null,
  },
  shipped: shipped.map((r) => ({
    surface: r.b.surface,
    branch: r.built.branch,
    score: r.v.score,
    reworked: r.reworked,
    summary: r.built.summary,
    caveats: r.built.caveats,
    praise: r.v.praise || null,
  })),
  rejected: killed.map((r) => ({
    surface: r.b.surface,
    branch: r.built ? r.built.branch : null,
    verdict: r.v.verdict,
    score: r.v.score,
    blockers: r.v.blockers,
  })),
  integration: [
    'Builders cannot run npm in worktrees (no node_modules) — nothing is verified-built yet.',
    'Next (main session, human-approved): for each shipped branch, merge onto an integration branch,',
    'run npm test + npm run build, drive the surface in the browser via ?preview=, then present for operator merge to main.',
  ].join(' '),
}
