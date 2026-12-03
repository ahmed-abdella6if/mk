import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'

const SiteContext = createContext(null)
const CACHE_KEY = 'mk_site_cache_v1'

function readCache() {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY)) || null
  } catch {
    return null
  }
}

export function SiteProvider({ children }) {
  const cached = readCache()
  const [state, setState] = useState(
    cached || { settings: {}, categories: [], sections: [], zones: [], banners: [], reviews: [] },
  )
  const [loaded, setLoaded] = useState(!!cached)

  const load = useCallback(async () => {
    const [s, c, h, z, b, r] = await Promise.all([
      supabase.from('site_settings').select('key,value'),
      supabase.from('categories').select('*').eq('is_visible', true).order('sort_order'),
      supabase.from('homepage_sections').select('*').order('sort_order'),
      supabase.from('delivery_zones').select('*').eq('is_active', true).order('sort_order'),
      supabase.from('banners').select('*').eq('is_active', true).order('sort_order'),
      supabase.from('reviews').select('*').eq('is_visible', true).order('sort_order'),
    ])
    const next = {
      settings: Object.fromEntries((s.data || []).map((x) => [x.key, x.value])),
      categories: c.data || [],
      sections: h.data || [],
      zones: z.data || [],
      banners: b.data || [],
      reviews: r.data || [],
    }
    setState(next)
    setLoaded(true)
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(next))
    } catch {
      /* storage unavailable */
    }
  }, [])

  useEffect(() => {
    load().catch(() => setLoaded(true))
  }, [load])

  const value = useMemo(() => {
    const section = (key) => state.sections.find((x) => x.key === key)
    return {
      ...state,
      loaded,
      reload: load,
      section,
      sectionVisible: (key) => section(key)?.is_visible !== false,
      s: (key) => state.settings[key] || {},
    }
  }, [state, loaded, load])

  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>
}

export const useSite = () => useContext(SiteContext)
