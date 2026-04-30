"use server"

import { updateTag } from 'next/cache'
import { cookies } from 'next/headers'
import { createServerClient } from '@supabase/ssr'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import type { SongSetting } from '@/lib/db/settings'
import type { PendingLog } from '@/lib/types'

async function getAuthClient() {
  const cookieStore = await cookies()
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return cookieStore.getAll() },
        setAll(cookiesToSet) {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options)
          }
        },
      },
    }
  )
}

async function requireAdmin() {
  const supabase = await getAuthClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')
  return user
}

// --- Song ---

export async function updateSong(song: SongSetting) {
  await requireAdmin()
  const db = createServerSupabaseClient()
  const { error } = await db.from('settings').upsert({
    key: 'current_song',
    value: song,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'key' })
  if (error) throw new Error(error.message)
  updateTag('song')
}

// --- Notes ---

export async function submitNote(content: string) {
  if (!content?.trim()) throw new Error('Note content required')
  if (content.length > 1000) throw new Error('Note too long')
  const db = createServerSupabaseClient()
  const { error } = await db.from('notes').insert({ content: content.trim() })
  if (error) throw new Error(error.message)
  updateTag('notes')
}

export async function removeNote(id: string) {
  await requireAdmin()
  const db = createServerSupabaseClient()
  const { error } = await db.from('notes').delete().eq('id', id)
  if (error) throw new Error(error.message)
  updateTag('notes')
}

// --- Habits ---

export async function createHabit(data: {
  name: string
  color?: string
  frequency?: 'daily' | 'weekly'
  isNegative?: boolean
  goal_per_week?: number
  parentId?: string
}) {
  await requireAdmin()
  const db = createServerSupabaseClient()
  const { data: maxOrder } = await db
    .from('habits')
    .select('order_index')
    .order('order_index', { ascending: false })
    .limit(1)
    .single()

  const { error } = await db.from('habits').insert({
    name: data.name,
    color: data.color || '#22c55e',
    frequency: data.frequency || 'daily',
    is_negative: data.isNegative || false,
    goal_per_week: data.goal_per_week,
    parent_id: data.parentId,
    order_index: (maxOrder?.order_index || 0) + 1,
  })
  if (error) throw new Error(error.message)
  updateTag('habits')
}

export async function editHabit(id: string, updates: {
  name?: string
  color?: string
  frequency?: 'daily' | 'weekly'
  isNegative?: boolean
  goal_per_week?: number
}) {
  await requireAdmin()
  const db = createServerSupabaseClient()
  const dbUpdates: any = {}
  if (updates.name !== undefined) dbUpdates.name = updates.name
  if (updates.color !== undefined) dbUpdates.color = updates.color
  if (updates.frequency !== undefined) dbUpdates.frequency = updates.frequency
  if (updates.isNegative !== undefined) dbUpdates.is_negative = updates.isNegative
  if (updates.goal_per_week !== undefined) dbUpdates.goal_per_week = updates.goal_per_week

  const { error } = await db.from('habits').update(dbUpdates).eq('id', id)
  if (error) throw new Error(error.message)
  updateTag('habits')
}

export async function removeHabit(id: string) {
  await requireAdmin()
  const db = createServerSupabaseClient()
  const { error } = await db.from('habits').delete().eq('id', id)
  if (error) throw new Error(error.message)
  updateTag('habits')
}

export async function reorderHabit(id: string, direction: 'up' | 'down') {
  await requireAdmin()
  const db = createServerSupabaseClient()
  const { data: allHabits } = await db
    .from('habits')
    .select('id, order_index, parent_id')
    .is('parent_id', null)
    .order('order_index', { ascending: true })
  if (!allHabits) return

  const index = allHabits.findIndex(h => h.id === id)
  if (index === -1) return
  const newIndex = direction === 'up' ? index - 1 : index + 1
  if (newIndex < 0 || newIndex >= allHabits.length) return

  const current = allHabits[index]
  const swap = allHabits[newIndex]
  await db.from('habits').update({ order_index: newIndex }).eq('id', current.id)
  await db.from('habits').update({ order_index: index }).eq('id', swap.id)
  updateTag('habits')
}

export async function submitHabitLogsAction(logs: PendingLog[]) {
  await requireAdmin()
  const db = createServerSupabaseClient()
  for (const log of logs) {
    if (log.completed) {
      await db.from('habit_logs').upsert({
        habit_id: log.habit_id,
        date_completed: log.date,
      }, { onConflict: 'habit_id,date_completed' })
    } else {
      await db.from('habit_logs').delete()
        .eq('habit_id', log.habit_id)
        .eq('date_completed', log.date)
    }
  }
  updateTag('habits')
}

// --- Pages ---

export async function createPage(data: {
  title: string
  headingImage?: string
  body?: string
  images?: string[]
  isFeatured?: boolean
  externalUrl?: string
}) {
  await requireAdmin()
  const db = createServerSupabaseClient()
  const { error } = await db.from('pages').insert({
    title: data.title,
    heading_image: data.headingImage,
    body: data.body || '',
    images: data.images || [],
    is_featured: data.isFeatured || false,
    external_url: data.externalUrl,
  })
  if (error) throw new Error(error.message)
  updateTag('pages')
}

export async function editPage(id: string, updates: {
  title?: string
  headingImage?: string
  body?: string
  images?: string[]
  isFeatured?: boolean
  externalUrl?: string
}) {
  await requireAdmin()
  const db = createServerSupabaseClient()
  const dbUpdates: any = { updated_at: new Date().toISOString() }
  if (updates.title !== undefined) dbUpdates.title = updates.title
  if (updates.headingImage !== undefined) dbUpdates.heading_image = updates.headingImage
  if (updates.body !== undefined) dbUpdates.body = updates.body
  if (updates.images !== undefined) dbUpdates.images = updates.images
  if (updates.isFeatured !== undefined) dbUpdates.is_featured = updates.isFeatured
  if (updates.externalUrl !== undefined) dbUpdates.external_url = updates.externalUrl

  const { error } = await db.from('pages').update(dbUpdates).eq('id', id)
  if (error) throw new Error(error.message)
  updateTag('pages')
}

export async function removePage(id: string) {
  await requireAdmin()
  const db = createServerSupabaseClient()
  const { error } = await db.from('pages').delete().eq('id', id)
  if (error) throw new Error(error.message)
  updateTag('pages')
}

export async function reorderPage(id: string, direction: 'up' | 'down') {
  await requireAdmin()
  const db = createServerSupabaseClient()

  const { data: currentPageData } = await db
    .from('pages')
    .select('id, order_index, is_featured')
    .eq('id', id)
    .single()
  if (!currentPageData) return

  const { data: pages } = await db
    .from('pages')
    .select('id, order_index, is_featured')
    .eq('is_featured', currentPageData.is_featured)
    .order('order_index', { ascending: true, nullsFirst: false })
  if (!pages || pages.length < 2) return

  const index = pages.findIndex(p => p.id === id)
  if (index === -1) return
  const newIndex = direction === 'up' ? index - 1 : index + 1
  if (newIndex < 0 || newIndex >= pages.length) return

  const current = pages[index]
  const swap = pages[newIndex]
  const currentOrder = current.order_index ?? index
  const swapOrder = swap.order_index ?? newIndex

  await db.from('pages').update({ order_index: -999 }).eq('id', current.id)
  await db.from('pages').update({ order_index: currentOrder }).eq('id', swap.id)
  await db.from('pages').update({ order_index: swapOrder }).eq('id', current.id)
  updateTag('pages')
}

export async function togglePageVisibilityAction(id: string) {
  await requireAdmin()
  const db = createServerSupabaseClient()
  const { data: page } = await db.from('pages').select('published').eq('id', id).single()
  if (!page) return
  await db.from('pages').update({ published: !page.published }).eq('id', id)
  updateTag('pages')
}

// --- Image upload ---

export async function uploadImageAction(formData: FormData): Promise<string | null> {
  await requireAdmin()
  const file = formData.get('file') as File
  const folder = (formData.get('folder') as string) || 'pages'
  if (!file) return null

  const db = createServerSupabaseClient()
  const ext = file.name.split('.').pop() || 'png'
  const fileName = `${folder}/${Date.now()}-${Math.random().toString(36).substring(7)}.${ext}`

  const { data, error } = await db.storage.from('images').upload(fileName, file, {
    cacheControl: '3600',
    upsert: false,
  })
  if (error || !data) return null

  const { data: urlData } = db.storage.from('images').getPublicUrl(data.path)
  return urlData.publicUrl
}
