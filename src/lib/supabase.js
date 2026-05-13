// supabase.js
// Singleton Supabase client for COmodex.
// Auth is the only Supabase surface used today; save-sync arrives in Wave 2.
//
// Env vars are read from Vite at build/dev time. Never log these values.

import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  throw new Error(
    'COmodex: missing Supabase configuration. ' +
    'Create `.env.local` at the project root with VITE_SUPABASE_URL and ' +
    'VITE_SUPABASE_ANON_KEY (see .env.example for the template), then restart ' +
    '`npm run dev`.'
  )
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
})
