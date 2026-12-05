'use client'

import { useMemo, useRef, useState } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'
import { ArrowDown, ArrowRight, Bookmark, BookOpen, Search, Sparkles } from 'lucide-react'
import { PRAYERS, type Prayer } from '@/data/prayers'
import { getOrganizationOptions, ORGANIZATION_MODES, prayerMatchesOrganization, type OrganizationMode } from '@/data/prayer-organization'
import { PrayerReaderModal } from './PrayerReaderModal'

function prayerArtwork(prayer: Prayer) {
  return `/prayer-art/${prayer.slug}.webp`
}

function PrayerCard({ prayer, onOpen }: { prayer: Prayer; onOpen: (prayer: Prayer) => void }) {
  const [saved, setSaved] = useState(false)
  const label = prayer.rubric
  return <motion.article className={`prayer-card art-${prayer.themeGradient}`} whileHover={{ y: -6 }} transition={{ duration: 0.24 }}>
    <div className="card-art"><img className="prayer-art-image" src={prayerArtwork(prayer)} alt={`Sacred artwork for ${prayer.title}`} loading="lazy" /><span className="card-art-label">{label}</span></div>
    <button className={`bookmark-button ${saved ? 'is-saved' : ''}`} aria-label={saved ? `Remove ${prayer.title} from saved prayers` : `Save ${prayer.title}`} aria-pressed={saved} onClick={() => setSaved(!saved)}><Bookmark fill={saved ? 'currentColor' : 'none'} /></button>
    <div className="card-shade" />
    <div className="card-content"><span className="card-category">{prayer.category}</span><h3>{prayer.title}</h3><p>{prayer.occasion}</p><div className="card-meta"><span>✦ &nbsp;{prayer.latinTitle}</span><span>{prayer.readTime} min</span></div><button className="pray-button" onClick={() => onOpen(prayer)}><BookOpen /> Pray now <ArrowRight /></button></div>
  </motion.article>
}

export function PrayerSanctuary({ additionalPrayers }: { additionalPrayers?: Prayer[] }) {
  const prayers = useMemo(() => [...PRAYERS, ...(additionalPrayers ?? [])], [additionalPrayers])
  const libraryRef = useRef<HTMLElement>(null)
  const heroRef = useRef<HTMLElement>(null)
  const [organizeBy, setOrganizeBy] = useState<OrganizationMode>('category')
  const [selectedGroup, setSelectedGroup] = useState('All prayers')
  const [query, setQuery] = useState('')
  const [activePrayer, setActivePrayer] = useState<Prayer | null>(null)
  const [dailyOpen, setDailyOpen] = useState(false)
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] })
  const lightOpacity = useTransform(scrollYProgress, [0, 0.85], [1, 0.3])
  const organizationOptions = getOrganizationOptions(organizeBy)
  const visiblePrayers = useMemo(() => prayers.filter((prayer) => prayerMatchesOrganization(prayer, organizeBy, selectedGroup) && `${prayer.title} ${prayer.latinTitle} ${prayer.occasion} ${prayer.category}`.toLowerCase().includes(query.toLowerCase())), [prayers, organizeBy, selectedGroup, query])
  const changeOrganization = (mode: OrganizationMode) => {
    setOrganizeBy(mode)
    setSelectedGroup(getOrganizationOptions(mode)[0])
  }
  const openPrayer = (prayer: Prayer) => { setDailyOpen(false); setActivePrayer(prayer) }
  const dailyPrayer = prayers[20]
  const featuredSlugs = ['hail-holy-queen', 'st-michael-prayer', 'angelus', 'anima-christi']
  const libraryPrayers = !query && selectedGroup === organizationOptions[0]
    ? [...featuredSlugs.map((slug) => visiblePrayers.find((prayer) => prayer.slug === slug)).filter((prayer): prayer is Prayer => Boolean(prayer)), ...visiblePrayers.filter((prayer) => !featuredSlugs.includes(prayer.slug))]
    : visiblePrayers
  const motes = Array.from({ length: 16 }, (_, i) => ({ left: `${7 + (i * 23) % 88}%`, delay: `${(i % 7) * -1.8}s`, duration: `${13 + (i % 8) * 2}s`, size: `${2 + (i % 3)}px` }))

  return <main>
    <header className="site-header"><a className="wordmark" href="#top" aria-label="Bread & Breath home"><img className="brand-mark" src="/bread-and-breath-mark.svg" alt="" /><span>BREAD &amp;<br />BREATH</span></a><nav className="header-nav"><a href="#library">The collection</a><button onClick={() => setDailyOpen(true)}>Today’s prayer <span className="nav-dot" /></button></nav><a className="header-index" href="#library">VOL. 01 <span>—</span> 2026</a></header>
    <section ref={heroRef} id="top" className="hero-section">
      <motion.div className="hero-light" style={{ opacity: lightOpacity }} aria-hidden="true" />
      <div className="hero-motes" aria-hidden="true">{motes.map((mote, index) => <i key={index} style={{ left: mote.left, animationDelay: mote.delay, animationDuration: mote.duration, width: mote.size, height: mote.size }} />)}</div>
      <div className="hero-copy"><motion.p className="eyebrow" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>Daily nourishment for the soul, stillness for the mind.</motion.p><motion.h1 initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.8 }}>Be still, and know<br />that <em>I am God.</em></motion.h1><motion.p className="hero-description" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.48 }}>A quiet digital sanctuary of categorized prayers for every season, emotion, and moment—giving you words when you don&apos;t have your own.</motion.p><motion.div className="hero-actions" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.65 }}><a className="button-primary" href="#library">Enter the sanctuary <ArrowDown /></a><button className="button-secondary" onClick={() => setDailyOpen(true)}><Sparkles /> Pray today’s focus</button></motion.div></div>
      <motion.div className="hero-portrait" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1.2 }}><div className="halo-ring" /><div className="portrait-image" role="img" aria-label="Classical devotional portrait of Christ in warm candlelight" /><span className="portrait-caption">A MOMENT OF STILLNESS <i>—</i> NO. 001</span></motion.div>
      <div className="hero-bottom"><span>PRAYER FOR EVERY SEASON</span><span>SCROLL TO EXPLORE ↓</span><span>EST. IN FAITH</span></div>
    </section>

    <section id="library" ref={libraryRef} className="library-section">
      <div className="section-topline"><span>THE COLLECTION</span><span>01 — {String(prayers.length).padStart(3, '0')} <i /> A LIVING TRADITION</span></div>
      <div className="library-heading"><div><p className="eyebrow">WORDS THAT HAVE CARRIED US</p><h2>A treasury for<br /><em>the inner life.</em></h2></div><p className="library-intro">Return to the prayers that hold the centuries. For the first light of morning, the hush before Mass, and every hour in between.</p></div>
      <div className="organization-controls">
        <div className="organization-switcher">
          <span className="organization-caption">BROWSE BY</span>
          <div className="organization-mode-list" role="group" aria-label="Organize prayers by">
            {ORGANIZATION_MODES.map((mode) => <button key={mode.id} className={`organization-mode-button ${organizeBy === mode.id ? 'active' : ''}`} onClick={() => changeOrganization(mode.id)} aria-pressed={organizeBy === mode.id}>{mode.label}</button>)}
          </div>
        </div>
        <div className="collection-tools">
          <div className="category-list" role="group" aria-label={`Filter prayers by ${organizeBy}`}>
            {organizationOptions.map((group) => <button key={group} className={`category-pill ${selectedGroup === group ? 'active' : ''}`} onClick={() => setSelectedGroup(group)} aria-pressed={selectedGroup === group}>{group}</button>)}
          </div>
          <label className="search-box"><Search /><span className="sr-only">Search the prayer library</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a prayer" /></label>
        </div>
      </div>
      <div className="result-line"><span>{selectedGroup === organizationOptions[0] ? 'A SELECTION FOR EVERY SEASON' : selectedGroup.toUpperCase()}</span><span>{String(visiblePrayers.length).padStart(2, '0')} PRAYERS</span></div>
      {visiblePrayers.length ? <div className="prayer-grid">{libraryPrayers.map((prayer) => <PrayerCard key={prayer.id} prayer={prayer} onOpen={openPrayer} />)}</div> : <div className="empty-state"><Sparkles className="empty-star" aria-hidden="true" /><p>No prayers found for “{query}”.</p><button onClick={() => { setQuery(''); setSelectedGroup(organizationOptions[0]) }}>Return to the collection</button></div>}
      <div className="collection-note"><Sparkles className="note-star" aria-hidden="true" /><p>May these words be a lamp for the path<br />and a resting place for the heart.</p><span>— PSALM 119:105</span></div>
    </section>
    <footer className="site-footer"><a className="wordmark" href="#top" aria-label="Bread & Breath home"><img className="brand-mark" src="/bread-and-breath-mark.svg" alt="" /><span>BREAD &amp;<br />BREATH</span></a><span>A QUIET PLACE, KEPT IN COMMON.</span><a href="#top">BACK TO THE BEGINNING ↑</a></footer>

    {dailyOpen && <div className="daily-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setDailyOpen(false) }}><section className="daily-card" role="dialog" aria-modal="true" aria-labelledby="daily-title"><button className="icon-button daily-close" onClick={() => setDailyOpen(false)} aria-label="Close daily prayer"><span>×</span></button><Sparkles className="daily-star" aria-hidden="true" /><p className="eyebrow">A PRAYER FOR THIS DAY</p><h2 id="daily-title">Begin again,<br /><em>with open hands.</em></h2><p className="daily-quote">“{dailyPrayer.segments[0].text.slice(0, 170)}…”</p><div className="daily-byline">TODAY’S FOCUS <span>·</span> {dailyPrayer.title}</div><button className="button-primary" onClick={() => openPrayer(dailyPrayer)}>Enter this prayer <ArrowRight /></button></section></div>}
    <PrayerReaderModal prayer={activePrayer} onClose={() => setActivePrayer(null)} />
  </main>
}
