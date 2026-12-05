import { PrayerSanctuary } from '@/components/PrayerSanctuary'
import type { Prayer } from '@/data/prayers'
import { cms } from '@/lib/cms'

export default async function Page() {
  const entries = await cms.getEntries('prayers')
  const additionalPrayers: Prayer[] = entries
    .filter(({ data }) => data.status === 'published')
    .map(({ slug, data }) => ({
      id: data.id,
      slug,
      title: data.title,
      latinTitle: data.latinTitle,
      category: data.category,
      occasion: data.occasion,
      readTime: data.readTime,
      rubric: data.rubric,
      themeGradient: data.themeGradient,
      segments: data.segments,
    }))

  return <PrayerSanctuary additionalPrayers={additionalPrayers} />
}
