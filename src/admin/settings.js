import { supabase } from '../lib/supabase'

export async function loadSettings() {
  const { data, error } = await supabase.from('site_settings').select('key,value')
  if (error) throw error
  return Object.fromEntries(data.map((r) => [r.key, r.value]))
}

export async function saveSettings(obj) {
  const rows = Object.entries(obj).map(([key, value]) => ({ key, value, updated_at: new Date().toISOString() }))
  const { error } = await supabase.from('site_settings').upsert(rows)
  if (error) throw error
}
