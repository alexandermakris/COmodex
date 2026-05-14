# Reviewer Brief Template

Use this when asking a reviewer Claude to verify a builder's branch.
The reviewer must be a **different Claude session** from the builder —
no shared context, no shared chat. That's what keeps reviews honest.

---

## Template

```
Task: review branch <feature/branch-name> against its acceptance criteria.

What changed (TL;DR): <one paragraph of what the builder reported>

To set up:
1. cd ~/Downloads/COmodex-review
2. cp ~/Downloads/COmodex/.env.local . (if not already there)
3. git fetch origin
4. git checkout <feature/branch-name>
5. npm install --no-fund --no-audit (only if package.json changed)
6. npm run build  — confirm it succeeds
7. npm run dev    — open http://localhost:5173

Acceptance criteria (must all pass):
- <criterion 1>
- <criterion 2>
- <criterion 3>

Smoke-test script (do this in the browser):
1. <click 1, expected result>
2. <click 2, expected result>
3. <click 3, expected result>
4. Confirm no console errors in DevTools.

Things to look at hard (files most likely to have bugs):
- <file:line>
- <file:line>

Out of scope:
- <thing not to review — e.g. "don't review Tycoon, this PR doesn't touch it">

Report format:
- Verdict: ✅ Ship  |  ⚠️ Ship with notes  |  ❌ Block
- If ⚠️ or ❌, list the specific issues with file:line references.
- If ✅, one-line summary confirming what works.

Do not edit code. If you find a bug, report it — the builder will fix.
```

## What makes a good review

- **Independent verification.** The reviewer must not just trust the
  builder's "✅ done" message. Reload the app, click through, watch
  the console.
- **Verdict is binary, notes are nuance.** A reviewer who answers
  "kinda works" is useless. Force a Ship / Ship-with-notes / Block.
- **Cold eyes.** Reviewer doesn't see operator chat or builder reasoning.
  If something is unclear from the brief alone, the brief is bad.
- **File:line references.** "The button doesn't work" is useless. "The
  Leagues button at CareerHub.jsx:204 doesn't navigate" is actionable.

## When the reviewer says ⚠️ or ❌

The operator decides what to do next:

- **⚠️ Ship with notes** — usually merge anyway and file the notes as a
  new backlog item. Don't block on small things.
- **❌ Block** — kick back to the builder with the reviewer's issues
  copy-pasted. The builder pushes a follow-up commit; reviewer
  re-reviews.

Never override the reviewer to merge. If you think the reviewer is
wrong, the brief was bad — fix the brief, re-review, don't merge
around it.
