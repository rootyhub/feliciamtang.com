import { unstable_cache } from 'next/cache'
import { createServerSupabaseClient, isServerSupabaseConfigured } from './supabase-server'
import type { Habit, Page } from './types'
import type { SongSetting } from './db/settings'
import type { Note } from './db/notes'

const DEFAULT_SONG: SongSetting = {
  title: "Don't Look Back in Anger",
  artist: "Oasis",
  albumCover: "/dontlookbackinanger.jpg",
  spotifyUrl: "https://open.spotify.com/track/7CVYxHq1L0Z4G84jTDS6Jl",
}

const toHabit = (row: any, subHabits?: Habit[]): Habit => ({
  id: row.id,
  name: row.name,
  color: row.color,
  frequency: row.frequency,
  goal_per_week: row.goal_per_week,
  isNegative: row.is_negative,
  subHabits,
  logs: {},
  created_at: row.created_at,
})

const toPage = (row: any): Page => ({
  id: row.id,
  title: row.title,
  slug: row.slug,
  headingImage: row.heading_image,
  body: row.body,
  excerpt: row.excerpt,
  images: row.images || [],
  createdAt: new Date(row.created_at).toISOString() as any,
  isFeatured: row.is_featured,
  externalUrl: row.external_url,
  layout: row.layout,
  published: row.published,
})

export const getCachedSong = unstable_cache(
  async (): Promise<SongSetting> => {
    if (!isServerSupabaseConfigured) return DEFAULT_SONG
    const supabase = createServerSupabaseClient()
    const { data, error } = await supabase
      .from('settings')
      .select('value')
      .eq('key', 'current_song')
      .single()
    if (error || !data) return DEFAULT_SONG
    return data.value as SongSetting
  },
  ['current-song'],
  { revalidate: 120, tags: ['song'] }
)

export const getCachedHabits = unstable_cache(
  async (): Promise<Habit[]> => {
    if (!isServerSupabaseConfigured) return []
    const supabase = createServerSupabaseClient()
    const { data: allHabits, error } = await supabase
      .from('habits')
      .select('*')
      .order('order_index', { ascending: true })
    if (error || !allHabits) return []

    const { data: logs } = await supabase.from('habit_logs').select('*')
    const logsMap: Record<string, Record<string, boolean>> = {}
    ;(logs || []).forEach((log: any) => {
      if (!logsMap[log.habit_id]) logsMap[log.habit_id] = {}
      logsMap[log.habit_id][log.date_completed] = true
    })

    const parentHabits = allHabits.filter((h: any) => !h.parent_id)
    const childHabits = allHabits.filter((h: any) => h.parent_id)

    return parentHabits.map((parent: any) => {
      const children = childHabits
        .filter((c: any) => c.parent_id === parent.id)
        .map((c: any) => ({ ...toHabit(c), logs: logsMap[c.id] || {} }))
      return {
        ...toHabit(parent, children.length > 0 ? children : undefined),
        logs: logsMap[parent.id] || {},
      }
    })
  },
  ['habits'],
  { revalidate: 60, tags: ['habits'] }
)

export const getCachedFeaturedPages = unstable_cache(
  async (): Promise<Page[]> => {
    if (!isServerSupabaseConfigured) return []
    const supabase = createServerSupabaseClient()
    const { data, error } = await supabase
      .from('pages')
      .select('*')
      .eq('is_featured', true)
      .eq('published', true)
      .order('order_index', { ascending: true, nullsFirst: false })
      .order('created_at', { ascending: false })
    if (error || !data) return []
    return data.map(toPage)
  },
  ['featured-pages'],
  { revalidate: 120, tags: ['pages'] }
)

export const getCachedNavPages = unstable_cache(
  async (): Promise<Page[]> => {
    if (!isServerSupabaseConfigured) return []
    const supabase = createServerSupabaseClient()
    const { data, error } = await supabase
      .from('pages')
      .select('*')
      .eq('is_featured', false)
      .eq('published', true)
      .order('order_index', { ascending: true, nullsFirst: false })
      .order('created_at', { ascending: false })
    if (error || !data) return []
    return data.map(toPage)
  },
  ['nav-pages'],
  { revalidate: 120, tags: ['pages'] }
)

export const getCachedNotes = unstable_cache(
  async (): Promise<Note[]> => {
    if (!isServerSupabaseConfigured) return []
    const supabase = createServerSupabaseClient()
    const { data, error } = await supabase
      .from('notes')
      .select('*')
      .order('created_at', { ascending: false })
    if (error || !data) return []
    return data.map((row: any) => ({
      id: row.id,
      content: row.content,
      createdAt: row.created_at,
    }))
  },
  ['notes'],
  { revalidate: 60, tags: ['notes'] }
)

export const getCachedPages = unstable_cache(
  async (): Promise<Page[]> => {
    if (!isServerSupabaseConfigured) return []
    const supabase = createServerSupabaseClient()
    const { data, error } = await supabase
      .from('pages')
      .select('*')
      .order('order_index', { ascending: true, nullsFirst: false })
      .order('created_at', { ascending: false })
    if (error || !data) return []
    return data.map(toPage)
  },
  ['all-pages'],
  { revalidate: 120, tags: ['pages'] }
)
