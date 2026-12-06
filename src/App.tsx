import { useEffect, useMemo, useRef, useState } from 'react'
import { SCRIPTS, lettersOf, scriptById } from './letters'
import { TraceBoard, type TraceHandle } from './TraceBoard'
import type { Score } from './score'

// Placeholder until a real tip page exists.
const TIP_URL = 'https://ko-fi.com/'
const KEY = 'akshara:v1'

type Saved = { script: string; stars: Record<string, Record<string, number>>; at: Record<string, number> }

function load(): Saved {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || '')
    if (s && typeof s === 'object') return { script: s.script ?? 'deva', stars: s.stars ?? {}, at: s.at ?? {} }
  } catch { /* first visit */ }
  return { script: 'deva', stars: {}, at: {} }
}

const loadedFonts = new Set<string>()
function useFont(family: string, sample: string): boolean {
  const [ready, setReady] = useState(loadedFonts.has(family))
  useEffect(() => {
    if (loadedFonts.has(family)) return setReady(true)
    setReady(false)
    const id = 'font-' + family.replace(/\s/g, '-')
    if (!document.getElementById(id)) {
      const l = document.createElement('link')
      l.id = id
      l.rel = 'stylesheet'
      l.href = `https://fonts.googleapis.com/css2?family=${family.replace(/ /g, '+')}:wght@500&display=block`
      document.head.appendChild(l)
    }
    let live = true
    const tryLoad = (n: number) =>
      document.fonts.load(`500 100px "${family}"`, sample).then((f) => {
        if (!live) return
        if (f.length || n > 20) {
          loadedFonts.add(family)
          setReady(true)
        } else setTimeout(() => tryLoad(n + 1), 150) // the stylesheet is still arriving
      })
    tryLoad(0)
    return () => {
      live = false
    }
  }, [family, sample])
  return ready
}

function useVoice(lang: string): SpeechSynthesisVoice | null {
  const [voice, setVoice] = useState<SpeechSynthesisVoice | null>(null)
  useEffect(() => {
    if (!('speechSynthesis' in window)) return
    const pick = () => {
      const want = lang.toLowerCase()
      const vs = speechSynthesis.getVoices()
      setVoice(vs.find((v) => v.lang.replace('_', '-').toLowerCase() === want) ?? vs.find((v) => v.lang.toLowerCase().startsWith(want.slice(0, 2))) ?? null)
    }
    pick()
    speechSynthesis.addEventListener('voiceschanged', pick)
    return () => speechSynthesis.removeEventListener('voiceschanged', pick)
  }, [lang])
  return voice
}

const CHEERS = ['Wonderful!', 'Super tracing!', 'You did it!', 'Shabaash!', 'Great job!']

function Stars({ n, size = 'text-base' }: { n: number; size?: string }) {
  return (
    <span className={size} aria-label={`${n} of 3 stars`}>
      {[0, 1, 2].map((i) => (
        <span key={i} className={i < n ? 'text-amber-400' : 'text-slate-200'}>★</span>
      ))}
    </span>
  )
}

export default function App() {
  const [saved, setSaved] = useState<Saved>(load)
  const script = scriptById(saved.script)
  const letters = useMemo(() => lettersOf(script), [script])
  const idx = Math.min(saved.at[script.id] ?? 0, letters.length - 1)
  const letter = letters[idx]
  const fontReady = useFont(script.font, letter.char)
  const voice = useVoice(script.lang)
  const board = useRef<TraceHandle>(null)
  const [hasInk, setHasInk] = useState(false)
  const [result, setResult] = useState<Score | null>(null)
  const [showAll, setShowAll] = useState(false)
  const myStars = saved.stars[script.id] ?? {}
  const done = letters.filter((l) => (myStars[l.char] ?? 0) > 0).length

  useEffect(() => localStorage.setItem(KEY, JSON.stringify(saved)), [saved])
  useEffect(() => setResult(null), [letter.char])

  const go = (i: number) => setSaved((s) => ({ ...s, at: { ...s.at, [script.id]: (i + letters.length) % letters.length } }))
  const speak = () => {
    if (!voice) return
    speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(letter.char)
    u.voice = voice
    u.lang = voice.lang
    u.rate = 0.8
    speechSynthesis.speak(u)
  }
  const check = () => {
    const r = board.current?.check()
    if (!r) return
    setResult(r)
    if (r.stars > (myStars[letter.char] ?? 0))
      setSaved((s) => ({ ...s, stars: { ...s.stars, [script.id]: { ...(s.stars[script.id] ?? {}), [letter.char]: r.stars } } }))
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col gap-4 px-4 pb-10 pt-4">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-orange-600">Akshara</h1>
          <p className="text-sm text-slate-600">Trace the letters of Indian scripts</p>
        </div>
        <div className="rounded-2xl bg-white px-3 py-2 text-right shadow-sm">
          <div className="text-xs text-slate-500">{script.name}</div>
          <div className="text-sm font-bold text-slate-800" data-testid="progress">{done} / {letters.length} letters</div>
        </div>
      </header>

      <nav aria-label="Choose a script" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {SCRIPTS.map((s) => (
          <button
            key={s.id}
            onClick={() => setSaved((v) => ({ ...v, script: s.id }))}
            className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-semibold shadow-sm transition ${s.id === script.id ? 'bg-orange-500 text-white' : 'bg-white text-slate-700'}`}
          >
            {s.name}
          </button>
        ))}
      </nav>

      <main className="flex flex-col gap-3 rounded-[2rem] bg-amber-50 p-3 shadow-sm ring-1 ring-amber-100">
        <div className="flex items-center justify-between px-1">
          <button onClick={() => go(idx - 1)} className="h-11 w-11 rounded-full bg-white text-xl shadow-sm" aria-label="Previous letter">‹</button>
          <div className="text-center">
            <div className="text-xs uppercase tracking-wide text-slate-500">{letter.kind} {idx + 1} of {letters.length}</div>
            <div className="text-lg font-bold text-slate-800">
              <span style={{ fontFamily: `"${script.font}", sans-serif` }} className="mr-2 text-2xl">{letter.char}</span>
              says “{letter.sound}”
            </div>
          </div>
          <button onClick={() => go(idx + 1)} className="h-11 w-11 rounded-full bg-white text-xl shadow-sm" aria-label="Next letter">›</button>
        </div>

        <div className="relative">
          <TraceBoard ref={board} char={letter.char} font={script.font} fontReady={fontReady} onInk={(h) => { setHasInk(h); if (h) setResult(null) }} />
          {!fontReady && <div className="absolute inset-0 grid place-items-center text-slate-400">Loading letters…</div>}
          {!hasInk && fontReady && !result && (
            <div className="pointer-events-none absolute bottom-3 left-0 right-0 text-center text-sm text-slate-400">Trace over the grey letter with your finger</div>
          )}
        </div>

        {result && (
          <div role="status" data-testid="result" className={`rounded-2xl px-4 py-3 text-center ${result.stars ? 'bg-green-100 text-green-900' : 'bg-white text-slate-700'}`}>
            <Stars n={result.stars} size="text-3xl" />
            <div className="font-bold">{result.stars ? CHEERS[idx % CHEERS.length] : 'Almost! Try going over the whole letter.'}</div>
            <div className="text-xs opacity-70">covered {Math.round(result.coverage * 100)}% · on the line {Math.round(result.precision * 100)}%</div>
          </div>
        )}

        <div className="grid grid-cols-3 gap-2">
          <button onClick={speak} disabled={!voice} title={voice ? 'Hear it' : 'This device has no voice for this language'} className="h-12 rounded-2xl bg-white font-semibold text-slate-700 shadow-sm disabled:opacity-40">🔊 Hear</button>
          <button onClick={() => { board.current?.clear(); setResult(null) }} className="h-12 rounded-2xl bg-white font-semibold text-slate-700 shadow-sm">↺ Clear</button>
          {result && result.stars > 0 ? (
            <button onClick={() => go(idx + 1)} className="h-12 rounded-2xl bg-green-600 font-bold text-white shadow-sm">Next →</button>
          ) : (
            <button onClick={check} disabled={!hasInk} className="h-12 rounded-2xl bg-orange-500 font-bold text-white shadow-sm disabled:opacity-40">✓ Check</button>
          )}
        </div>
      </main>

      <section>
        <button onClick={() => setShowAll((v) => !v)} className="text-sm font-semibold text-orange-700">
          {showAll ? 'Hide' : 'Show'} all {letters.length} letters
        </button>
        {showAll && (
          <div className="mt-2 grid grid-cols-6 gap-1.5 sm:grid-cols-8">
            {letters.map((l, i) => (
              <button key={l.char} onClick={() => go(i)} className={`flex flex-col items-center rounded-xl py-1 shadow-sm ${i === idx ? 'bg-orange-100 ring-2 ring-orange-400' : 'bg-white'}`}>
                <span style={{ fontFamily: `"${script.font}", sans-serif` }} className="text-xl leading-tight">{l.char}</span>
                <Stars n={myStars[l.char] ?? 0} size="text-[10px]" />
              </button>
            ))}
          </div>
        )}
      </section>

      <footer className="mt-2 space-y-3 rounded-2xl bg-white p-4 text-sm text-slate-600 shadow-sm">
        <p><b className="text-slate-800">For parents:</b> free, no ads, no sign-up, nothing leaves your phone. Stars are saved on this device. Nine scripts, ten languages: Hindi and Marathi (Devanagari), Odia, Bengali and Assamese, Gujarati, Punjabi, Tamil, Telugu, Kannada and Malayalam.</p>
        <p>Printable worksheet packs are coming. If this helps your child, you can buy us a chai.</p>
        <a href={TIP_URL} target="_blank" rel="noopener" className="inline-block rounded-full bg-orange-500 px-4 py-2 font-bold text-white shadow-sm">☕ Buy us a chai</a>
      </footer>
    </div>
  )
}
