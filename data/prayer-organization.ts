import type { Prayer } from './prayers'

export type OrganizationMode = 'category' | 'occasion' | 'season' | 'collection'

export const ORGANIZATION_MODES: { id: OrganizationMode; label: string }[] = [
  { id: 'category', label: 'Category' },
  { id: 'occasion', label: 'Occasion' },
  { id: 'season', label: 'Liturgical season' },
  { id: 'collection', label: 'Curated collections' },
]

const occasionGroups = [
  'Daily prayer',
  'Mass & the sacraments',
  'Marian devotion',
  'Comfort & protection',
  'Mercy & remembrance',
  'Saints & litanies',
  'For others',
  'Discernment & daily life',
]

const seasons = ['Advent', 'Christmas', 'Lent', 'Easter', 'Ordinary Time']

const collections = [
  'Daily foundations',
  'Mary & the Rosary',
  'At Mass',
  'Comfort in difficult days',
  'Praying for others',
  'Saints & traditional devotions',
]

const seasonalSlugs: Record<string, string[]> = {
  Advent: ['act-of-hope', 'angelus', 'magnificat', 'prayer-to-st-joseph', 'prayer-for-vocations', 'hail-holy-queen', 'prayer-for-the-advent-journey'],
  Christmas: ['prayer-to-divine-child-jesus', 'our-father', 'hail-mary', 'glory-be', 'guardian-angel-prayer', 'prayer-to-the-holy-name'],
  Lent: ['act-of-contrition', 'three-oclock-prayer', 'divine-mercy-chaplet-opening', 'litany-of-humility', 'anima-christi', 'prayer-to-the-sacred-heart'],
  Easter: ['regina-caeli', 'act-of-faith', 'divine-mercy-chaplet-opening', 'prayer-for-the-church', 'prayer-for-christian-unity', 'prayer-of-thanksgiving'],
}

const dailySlugs = new Set([
  'sign-of-the-cross', 'our-father', 'glory-be', 'apostles-creed', 'morning-offering', 'act-of-faith', 'act-of-hope', 'act-of-love',
  'angelus', 'evening-prayer', 'prayer-before-meals', 'grace-after-meals', 'prayer-of-thanksgiving', 'prayer-for-work', 'jesus-prayer',
  'prayer-before-study', 'prayer-after-study', 'prayer-for-wisdom-st-thomas', 'prayer-to-the-holy-name', 'prayer-for-the-end-of-the-day',
  'prayer-for-teachers', 'prayer-for-students', 'prayer-for-patience', 'prayer-for-generosity',
])

const massSlugs = new Set(['nicene-creed', 'divine-praises', 'litany-of-the-sacred-heart'])

const othersSlugs = new Set([
  'prayer-for-the-sick', 'prayer-for-the-family', 'prayer-for-children', 'prayer-for-vocations', 'prayer-for-the-pope',
  'prayer-for-the-church', 'prayer-for-peace', 'prayer-for-christian-unity', 'prayer-for-travelers', 'prayer-for-enemies',
  'prayer-for-the-lonely', 'prayer-for-the-homeless', 'prayer-for-creation', 'prayer-for-the-departed', 'prayer-for-a-happy-death',
  'prayer-for-the-poor', 'prayer-for-refugees', 'prayer-for-peace-in-the-family', 'prayer-for-unborn-life',
  'prayer-for-expectant-parents', 'prayer-for-teachers', 'prayer-for-students', 'prayer-for-the-persecuted', 'prayer-for-employment',
])

function occasionFor(prayer: Prayer) {
  const text = `${prayer.title} ${prayer.occasion}`.toLowerCase()
  if (prayer.category === 'Before & After Mass' || /\b(mass|communion|adoration|confession|sacrament)\b/.test(text)) return 'Mass & the sacraments'
  if (prayer.category === 'Marian & Rosary') return 'Marian devotion'
  if (prayer.category === 'Morning & Night' || /\b(morning|evening|night|bedtime|beginning of the day)\b/.test(text)) return 'Daily prayer'
  if (prayer.category === 'Healing & Protection' || /\b(sick|ill|lonely|homeless|comfort|protection|courage|distress)\b/.test(text)) return 'Comfort & protection'
  if (prayer.category === 'Mercy & Repentance' || /\b(forgive|forgiveness|repentance|departed|death|mercy|sin)\b/.test(text)) return 'Mercy & remembrance'
  if (prayer.category === 'Saints & Angels' || prayer.category === 'Litanies & Novenas') return 'Saints & litanies'
  if (/\b(for the|for those|for someone|for all)\b/.test(text)) return 'For others'
  return 'Discernment & daily life'
}

function seasonsFor(prayer: Prayer) {
  const matched = seasons.slice(0, 4).filter((season) => seasonalSlugs[season].includes(prayer.slug))
  if (matched.length) return matched
  return ['Ordinary Time']
}

function collectionsFor(prayer: Prayer) {
  const matches: string[] = []
  if (dailySlugs.has(prayer.slug)) matches.push('Daily foundations')
  if (prayer.category === 'Marian & Rosary') matches.push('Mary & the Rosary')
  if (prayer.category === 'Before & After Mass' || massSlugs.has(prayer.slug)) matches.push('At Mass')
  if (['Healing & Protection', 'Mercy & Repentance'].includes(prayer.category)) matches.push('Comfort in difficult days')
  if (othersSlugs.has(prayer.slug)) matches.push('Praying for others')
  if (prayer.category === 'Saints & Angels' || prayer.category === 'Litanies & Novenas') matches.push('Saints & traditional devotions')
  return matches
}

export function getOrganizationOptions(mode: OrganizationMode) {
  const groups = mode === 'category'
    ? ['Essential Daily', 'Marian & Rosary', 'Litanies & Novenas', 'Mercy & Repentance', 'Saints & Angels', 'Before & After Mass', 'Morning & Night', 'Healing & Protection']
    : mode === 'occasion'
      ? occasionGroups
      : mode === 'season'
        ? seasons
        : collections
  const allLabel = mode === 'category' ? 'All prayers' : mode === 'occasion' ? 'All occasions' : mode === 'season' ? 'All seasons' : 'All collections'
  return [allLabel, ...groups]
}

export function prayerMatchesOrganization(prayer: Prayer, mode: OrganizationMode, group: string) {
  if (group.startsWith('All ')) return true
  if (mode === 'category') return prayer.category === group
  if (mode === 'occasion') return occasionFor(prayer) === group
  if (mode === 'season') return seasonsFor(prayer).includes(group)
  return collectionsFor(prayer).includes(group)
}
