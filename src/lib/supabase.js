import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!url || !key) {
  console.error('Missing VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY')
}

// Only the public (publishable/anon) key is ever used in the browser.
export const supabase = createClient(url, key, {
  auth: { persistSession: true, autoRefreshToken: true },
})
