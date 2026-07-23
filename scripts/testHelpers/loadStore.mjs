// Test-only bridge that loads src/state/store.jsx under plain `node --test`.
//
// store.jsx is a .jsx file containing real JSX (StoreProvider), and Node's
// native ESM loader rejects the .jsx extension outright — it never even gets
// to parsing the JSX syntax. Rather than extract the pure reducer logic into
// a separate .js file (a real refactor, out of scope for adding tests), we
// reuse Vite's own dev-server transform pipeline via `ssrLoadModule` — the
// same JSX transform the app already runs on, just invoked programmatically.
// Zero production-code risk: nothing about how the app builds or runs changes.
//
// newCareer() seeds itself from `(Date.now() ^ Math.random()*1e9) >>> 0`
// (store.jsx), and that seed then drives everything else in the initial
// state (price history, fleet, rivals, cohort — all seeded generators). For
// deterministic tests we temporarily stub Math.random/Date.now around the
// newCareer() call so its internal seed is fixed and reproducible, then
// restore the originals immediately after.

import { createServer } from 'vite'

let serverPromise = null
let modulePromise = null

function getServer() {
  if (!serverPromise) {
    serverPromise = createServer({
      configFile: false,
      root: process.cwd(),
      server: { middlewareMode: true },
      appType: 'custom',
      logLevel: 'silent',
    })
  }
  return serverPromise
}

// Load store.jsx's exports once per test process (module-level memoized —
// node --test runs each test FILE in its own process, so this only pays the
// Vite server startup cost once per file, not once per test() call).
export async function loadStore() {
  if (!modulePromise) {
    modulePromise = getServer().then((server) => server.ssrLoadModule('/src/state/store.jsx'))
  }
  return modulePromise
}

// Call after all tests in a file are done (e.g. in a `test.after` hook) to
// let the process exit cleanly instead of hanging on the Vite server.
export async function closeStore() {
  if (serverPromise) {
    const server = await serverPromise
    await server.close()
  }
}

// Build a deterministic newCareer() state: same opts always produce the same
// state, byte-for-byte, across runs and machines.
export function deterministicNewCareer(newCareerFn, opts, fixedSeedInputs = { dateNow: 1_700_000_000_000, random: 0.42 }) {
  const origRandom = Math.random
  const origDateNow = Date.now
  try {
    Math.random = () => fixedSeedInputs.random
    Date.now = () => fixedSeedInputs.dateNow
    return newCareerFn(opts)
  } finally {
    Math.random = origRandom
    Date.now = origDateNow
  }
}
