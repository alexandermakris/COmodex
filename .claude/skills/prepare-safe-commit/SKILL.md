---
name: prepare-safe-commit
description: Prepare a safe, scoped commit — checks git status and the full diff for secrets/.env files/credentials/generated files/accidental large files, runs npm test and npm run build, verifies branch name and scope, then creates one descriptive commit. Use before committing any change. Stops before pushing unless explicitly told to push.
---

# Prepare a safe commit

## Steps

1. **Read `git status`** (not `-uall`) and the **full diff** of what's
   staged and unstaged. Know exactly what would be committed.
2. **Scan for anything that must never be committed:**
   - Secrets, API keys, tokens, credentials — even inside a filename
     that looks innocuous, check contents.
   - `.env`, `.env.local`, or any `.env.*` file.
   - Build output (`dist/`) or other generated artifacts.
   - Accidentally-large files that don't belong (binaries, dumps,
     screenshots not meant for the repo).
   If anything matches, stop and flag it — don't commit until it's
   unstaged or the user confirms it's intentional.
3. **Run `npm test` and `npm run build`.** Both must pass. Do not
   commit on top of a failing test or a broken build unless the user
   explicitly says otherwise (e.g. a WIP commit they've asked for).
4. **Verify branch name and scope.** Confirm you're not on `main`.
   Confirm the diff matches what the branch name/task implies — if the
   branch is `fix/options-pricing` and the diff touches five unrelated
   files, that's a signal to ask before committing everything together.
5. **Create one descriptive commit.** One concern per commit (per
   CLAUDE.md); imperative mood subject line; body explains *why* when
   the *what* isn't obvious from the diff alone. Match the style of
   recent commits (`git log --oneline -10`).
6. **Stop before pushing.** Do not `git push` unless the user explicitly
   asked you to push in this same request. Report the commit hash and
   a one-line summary of what's in it.
