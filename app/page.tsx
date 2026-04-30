import { getCachedSong, getCachedHabits, getCachedFeaturedPages, getCachedNavPages, getCachedNotes } from '@/lib/data'
import HomeClient from '@/components/HomeClient'

export default async function Home() {
  const [song, habits, featuredPages, navPages, notes] = await Promise.all([
    getCachedSong(),
    getCachedHabits(),
    getCachedFeaturedPages(),
    getCachedNavPages(),
    getCachedNotes(),
  ])

  return (
    <HomeClient
      song={song}
      habits={habits}
      featuredPages={featuredPages}
      navPages={navPages}
      notes={notes}
    />
  )
}
