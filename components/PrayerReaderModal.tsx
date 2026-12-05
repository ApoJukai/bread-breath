'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { AudioLines, Pause, Play, Volume2, X } from 'lucide-react'
import type { Prayer } from '@/data/prayers'

type Props = { prayer: Prayer | null; onClose: () => void }

function voiceQuality(voice: SpeechSynthesisVoice) {
  const name = `${voice.name} ${voice.voiceURI}`.toLowerCase()
  return (/(neural|natural|premium|enhanced|online)/.test(name) ? 5 : 0)
    + (/(aria|jenny|ava|emma|samantha|google us english)/.test(name) ? 3 : 0)
    + (voice.lang.toLowerCase() === 'en-us' ? 2 : 0)
    + (voice.lang.toLowerCase().startsWith('en-gb') ? 1 : 0)
}

export function PrayerReaderModal({ prayer, onClose }: Props) {
  const [fontSize, setFontSize] = useState<'text-lg' | 'text-xl' | 'text-2xl'>('text-xl')
  const [serif, setSerif] = useState(true)
  const [voice, setVoice] = useState<SpeechSynthesisVoice | null>(null)
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([])
  const [rate, setRate] = useState(0.9)
  const [playing, setPlaying] = useState(false)
  const [activeLine, setActiveLine] = useState(-1)
  const [ambientOn, setAmbientOn] = useState(false)
  const ambientRef = useRef<{ context: AudioContext; oscillators: OscillatorNode[]; master: GainNode } | null>(null)
  const generatedAudioRef = useRef<{ audio: HTMLAudioElement; url: string } | null>(null)
  const [voiceMode, setVoiceMode] = useState<'groq' | 'device'>('groq')
  const [voiceError, setVoiceError] = useState('')

  const lines = useMemo(() => prayer?.segments.flatMap((segment) => segment.text.split(/(?<=[.!?])\s+/).filter(Boolean)) ?? [], [prayer])

  useEffect(() => {
    if (!prayer) return
    const loadVoices = () => {
      const english = window.speechSynthesis.getVoices()
        .filter((item) => item.lang.toLowerCase().startsWith('en'))
        .sort((first, second) => voiceQuality(second) - voiceQuality(first))
      setVoices(english)
      setVoice((current) => current && english.some((item) => item.name === current.name)
        ? current
        : english[0] ?? null)
    }
    loadVoices()
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices)
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.speechSynthesis.cancel()
      window.speechSynthesis.removeEventListener('voiceschanged', loadVoices)
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
      if (ambientRef.current) {
        const { context, oscillators } = ambientRef.current
        oscillators.forEach((oscillator) => oscillator.stop())
        void context.close()
        ambientRef.current = null
        setAmbientOn(false)
      }
      if (generatedAudioRef.current) {
        generatedAudioRef.current.audio.pause()
        URL.revokeObjectURL(generatedAudioRef.current.url)
        generatedAudioRef.current = null
      }
    }
  }, [prayer, onClose])

  useEffect(() => {
    if (activeLine >= 0) document.getElementById(`reader-line-${activeLine}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [activeLine])

  if (!prayer) return null

  const toggleAmbient = async () => {
    if (ambientRef.current) {
      const { context, oscillators, master } = ambientRef.current
      master.gain.setTargetAtTime(0, context.currentTime, 0.18)
      oscillators.forEach((oscillator) => oscillator.stop(context.currentTime + 0.6))
      ambientRef.current = null
      window.setTimeout(() => { void context.close() }, 700)
      setAmbientOn(false)
      return
    }
    const AudioContextClass = window.AudioContext
    if (!AudioContextClass) return
    const context = new AudioContextClass()
    await context.resume()
    const master = context.createGain()
    master.gain.value = 0.035
    master.connect(context.destination)
    const oscillators = [110, 164.81, 220].map((frequency, index) => {
      const oscillator = context.createOscillator()
      const gain = context.createGain()
      oscillator.type = 'sine'
      oscillator.frequency.value = frequency
      gain.gain.value = index === 1 ? 0.24 : 0.16
      oscillator.connect(gain)
      gain.connect(master)
      oscillator.start()
      return oscillator
    })
    ambientRef.current = { context, oscillators, master }
    setAmbientOn(true)
  }

  const stop = () => {
    window.speechSynthesis.cancel()
    if (generatedAudioRef.current) {
      generatedAudioRef.current.audio.pause()
      URL.revokeObjectURL(generatedAudioRef.current.url)
      generatedAudioRef.current = null
    }
    setPlaying(false)
    setActiveLine(-1)
  }

  const speakWithDeviceVoice = (index: number) => {
    if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
      setPlaying(false)
      setActiveLine(-1)
      setVoiceError('Device voice is not available in this browser.')
      return
    }

    setPlaying(true)
    let current = index
    const speakNext = () => {
      if (current >= lines.length) { setPlaying(false); setActiveLine(-1); return }
      const lineIndex = current++
      setActiveLine(lineIndex)
      const utterance = new SpeechSynthesisUtterance(lines[lineIndex])
      utterance.rate = rate
      if (voice) utterance.voice = voice
      utterance.onend = speakNext
      utterance.onerror = () => { setPlaying(false); setActiveLine(-1); setVoiceError('The device voice could not be played.') }
      window.speechSynthesis.speak(utterance)
    }
    speakNext()
  }

  const fallbackToDeviceVoice = (index: number) => {
    setVoiceMode('device')
    setVoiceError('AI voice is unavailable. Continuing with your device voice.')
    speakWithDeviceVoice(index)
  }

  const speakFrom = async (index: number) => {
    window.speechSynthesis.cancel()
    setVoiceError('')
    if (generatedAudioRef.current) {
      generatedAudioRef.current.audio.pause()
      URL.revokeObjectURL(generatedAudioRef.current.url)
      generatedAudioRef.current = null
    }

    if (voiceMode === 'groq') {
      setPlaying(true)
      setActiveLine(index)
      let fallbackStarted = false
      const useDeviceVoice = () => {
        if (fallbackStarted) return
        fallbackStarted = true
        fallbackToDeviceVoice(index)
      }
      try {
        const response = await fetch('/api/voice', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: lines.slice(index).join(' ') }),
        })
        if (!response.ok) throw new Error('Voice generation failed')
        const url = URL.createObjectURL(await response.blob())
        const audio = new Audio(url)
        generatedAudioRef.current = { audio, url }
        audio.onended = () => {
          URL.revokeObjectURL(url)
          generatedAudioRef.current = null
          setPlaying(false)
          setActiveLine(-1)
        }
        audio.onerror = () => {
          URL.revokeObjectURL(url)
          generatedAudioRef.current = null
          useDeviceVoice()
        }
        await audio.play()
      } catch {
        if (generatedAudioRef.current) {
          generatedAudioRef.current.audio.pause()
          URL.revokeObjectURL(generatedAudioRef.current.url)
          generatedAudioRef.current = null
        }
        useDeviceVoice()
      }
      return
    }

    speakWithDeviceVoice(index)
  }

  let lineIndex = -1
  return (
    <div className="reader-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="reader-panel" role="dialog" aria-modal="true" aria-labelledby="reader-title">
        <header className="reader-header">
          <div className="reader-brand"><img className="brand-mark" src="/bread-and-breath-mark.svg" alt="" /><span>BREAD &amp; BREATH</span></div>
          <button className="icon-button" onClick={onClose} aria-label="Close prayer"><X /></button>
        </header>
        <div className="reader-scroll">
          <div className="reader-kicker">{prayer.rubric}</div>
          <h2 id="reader-title" className="reader-title">{prayer.title}</h2>
          <p className="reader-latin">{prayer.latinTitle}</p>
          <div className="reader-tools" aria-label="Reading options">
            <label className="reader-select-label">Text size <select value={fontSize} onChange={(event) => setFontSize(event.target.value as typeof fontSize)}><option value="text-lg">Normal</option><option value="text-xl">Large</option><option value="text-2xl">XL</option></select></label>
            <button className="text-toggle" onClick={() => setSerif(!serif)}>{serif ? 'Serif' : 'Sans'} text</button>
          </div>
          <div className={`prayer-copy ${fontSize} ${serif ? 'font-serif' : 'font-sans'}`}>
            {prayer.segments.map((segment, segmentIndex) => (
              <p key={`${prayer.id}-${segmentIndex}`} className={`prayer-segment ${segment.role === 'versicle' ? 'rubric-line' : segment.role === 'response' ? 'response-line' : ''}`}>
                {segment.text.split(/(?<=[.!?])\s+/).filter(Boolean).map((line, index) => {
                  const currentIndex = ++lineIndex
                  return <button key={index} id={`reader-line-${currentIndex}`} className={`spoken-line ${activeLine === currentIndex ? 'spoken-active' : ''}`} onClick={() => speakFrom(currentIndex)} aria-label={`Play from: ${line}`}>
                    {segment.role === 'versicle' ? <><span className="rubric-prefix">V.</span> {line}</> : segment.role === 'response' ? <><span className="rubric-prefix">R.</span> {line}</> : line}
                  </button>
                })}
              </p>
            ))}
          </div>
          <p className="reader-footnote">Take a moment of silence when you have finished.</p>
        </div>
        {voiceError && <p className="voice-error" role="status">{voiceError}</p>}
        <footer className="audio-dock">
          <button className="audio-play" onClick={() => playing ? stop() : speakFrom(Math.max(0, activeLine))} aria-label={playing ? 'Pause reading' : 'Play prayer'}>{playing ? <Pause /> : <Play />}</button>
          <div className="audio-details"><strong>{playing ? 'In prayer' : 'Listen & pray'}</strong><span>{activeLine >= 0 ? `Line ${activeLine + 1} of ${lines.length}` : `${prayer.readTime} minute reading`}</span></div>
          <div className="audio-controls"><Volume2 aria-hidden="true" /><button className={`ambient-toggle ${ambientOn ? 'ambient-active' : ''}`} onClick={() => void toggleAmbient()} aria-pressed={ambientOn}><AudioLines aria-hidden="true" />{ambientOn ? 'Ambient on' : 'Ambient pad'}</button><select aria-label="Reading voice" value={voiceMode === 'groq' ? 'groq' : voice?.name ?? 'device'} onChange={(event) => { if (event.target.value === 'groq') { setVoiceMode('groq'); return } setVoiceMode('device'); setVoice(voices.find((item) => item.name === event.target.value) ?? null) }}><option value="groq">AI voice · Groq</option><option value="device">Best device voice</option>{voices.map((item) => <option key={item.name} value={item.name}>{item.name}{item.lang ? ` · ${item.lang}` : ''}</option>)}</select><select aria-label="Speaking pace" value={rate} onChange={(event) => setRate(Number(event.target.value))}><option value={0.8}>0.8× Contemplative</option><option value={0.9}>0.9× Reverent</option><option value={1}>1.0× Normal</option></select></div>
        </footer>
      </section>
    </div>
  )
}
