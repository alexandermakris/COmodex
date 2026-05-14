# Builder Brief Template

Use this when writing a task prompt for a builder Claude. The builder
won't see your conversation — it sees only this brief. Make it
self-contained.

---

## Template

```
Task: <one-sentence task title>

Background: <2-3 sentences. Why does this matter? What does the player
see when it's done? What product decision drives this?>

Files to touch:
- <path>      <one-line reason>
- <path>      <one-line reason>

Steps:
1. <numbered, concrete step>
2. <numbered, concrete step>
3. ...

Do NOT touch:
- <file or folder>      <why it's off-limits>
- <file or folder>      <why it's off-limits>

Verification:
- `npm run build` must succeed
- Start `npm run dev`, open http://localhost:5173, and verify:
  - <specific clickthrough 1>
  - <specific clickthrough 2>
- No console errors

Commit & branch:
- Branch: <feature/something>  (already exists / create from main)
- Commit message: "<type>: <subject>"
  (types: feat, refactor, fix, docs, chore, perf, test)
- Push to origin <branch> when done. Do not merge to main.

If anything is ambiguous, ask before proceeding. Do not widen scope —
unrelated bugs should be noted in commit message, not fixed inline.
```

## What makes a good brief

- **Concrete file paths.** Builders waste context exploring; you've
  already done that.
- **Acceptance criteria, not just behavior.** Specify the smoke test
  the builder runs — same one the reviewer will run.
- **Explicit do-not-touch list.** Especially when other builders are
  working in parallel. Avoids merge conflicts.
- **Short.** A 30-line brief is fine. A 200-line brief means you're
  designing inside the brief — design here, simplify there.

## What makes a bad brief

- "Refactor X to be better." Unclear acceptance criteria.
- "Build the Flash mode." Too vague — what files, what UX, what data
  model?
- "While you're at it, also fix Y." Scope creep at the source.
- Anything that requires the builder to make product decisions.
  Decisions belong in the operator/chat, not in the worker.
