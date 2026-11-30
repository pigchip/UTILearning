import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, MotionConfig, motion, useAnimate } from 'motion/react'
import lesson from './data/lesson8.json'
import dictionary from './data/dictionary.json'
import { playSentence, playWord, stopAudio } from './audio.js'
import { numbersToTones } from './pinyin.js'
import { candidates, loadIme } from './ime.js'
import { sfx } from './sfx.js'

const STORAGE_KEY = 'leccion8-unknown-words'
const TRANSLATION_KEY = 'leccion8-show-translation'
const LONG_PRESS_MS = 450
const DEFAULT_REPS = 5
const REPS_OPTIONS = [5, 10, 15, 20]

const isWord = (token) => Boolean(dictionary[token])

// Words in order of first appearance, used to sort flashcards.
const wordOrder = lesson.sections
  .flatMap((s) => s.sentences.flatMap((x) => [...x.q, ...x.a]))
  .filter(isWord)
  .filter((w, i, all) => all.indexOf(w) === i)

function loadSelection() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
    return new Set(saved.filter(isWord))
  } catch {
    return new Set()
  }
}

function Word({ word, selected, onToggle }) {
  const timer = useRef(null)
  const longPressed = useRef(false)

  const start = () => {
    longPressed.current = false
    timer.current = setTimeout(() => {
      longPressed.current = true
      onToggle(word)
    }, LONG_PRESS_MS)
  }
  const cancel = () => clearTimeout(timer.current)

  return (
    <button
      type="button"
      className={`word${selected ? ' selected' : ''}`}
      aria-pressed={selected}
      onPointerDown={start}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onContextMenu={(e) => e.preventDefault()}
      onClick={() => {
        if (longPressed.current) {
          longPressed.current = false
          return
        }
        onToggle(word)
      }}
    >
      {word}
    </button>
  )
}

function Line({ tokens, es, en, reply, showTranslation, selected, onToggle }) {
  const text = tokens.join('')
  return (
    <div className={`line${reply ? ' reply' : ''}`}>
      <button
        type="button"
        className="play"
        aria-label={`Escuchar: ${text}`}
        title="Escuchar"
        onClick={() => playSentence(text, { voice: loadPrefs().voice })}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          {ICONS.sound}
        </svg>
      </button>
      <div>
        <span className="sentence" lang="zh-CN">
          {tokens.map((t, j) =>
            isWord(t) ? (
              <Word key={j} word={t} selected={selected.has(t)} onToggle={onToggle} />
            ) : (
              <span key={j} className="punct">
                {t}
              </span>
            ),
          )}
        </span>
        {showTranslation && (
          <p className="translation">
            <span lang="es">{es}</span>
            <span lang="en">{en}</span>
          </p>
        )}
      </div>
    </div>
  )
}

function Reader({ selected, onToggle, onClear, onContinue }) {
  const [showTranslation, setShowTranslation] = useState(() => localStorage.getItem(TRANSLATION_KEY) === '1')
  const toggleTranslation = () =>
    setShowTranslation((v) => {
      localStorage.setItem(TRANSLATION_KEY, v ? '0' : '1')
      return !v
    })

  return (
    <>
      <header className="top">
        <div>
          <h1 lang="zh-CN">{lesson.title}</h1>
          <p className="subtitle">{lesson.subtitle}</p>
        </div>
        <div className="top-side">
          <p className="hint">Toca o mantén presionada una palabra que no conozcas para marcarla.</p>
          <button type="button" className="btn ghost small" aria-pressed={showTranslation} onClick={toggleTranslation}>
            {showTranslation ? 'Ocultar traducción' : 'Mostrar traducción'}
          </button>
        </div>
      </header>

      <main>
        {lesson.sections.map((section) => (
          <section key={section.id} className="section">
            <h2>{section.title}</h2>
            <ol className="sentences">
              {section.sentences.map((s, i) => (
                <li key={i}>
                  <span className="num">{i + 1}</span>
                  <div className="pair">
                    <Line tokens={s.q} es={s.qEs} en={s.qEn} {...{ showTranslation, selected, onToggle }} />
                    <Line tokens={s.a} es={s.aEs} en={s.aEn} reply {...{ showTranslation, selected, onToggle }} />
                  </div>
                </li>
              ))}
            </ol>
          </section>
        ))}
        <p className="license">
          Frases y respuestas originales, inspiradas en el vocabulario de Chino 100 · Lección 8 ·{' '}
          <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">
            CC BY 4.0
          </a>
        </p>
      </main>

      <footer className="bar">
        <span>
          <strong>{selected.size}</strong> palabra
          {selected.size === 1 ? '' : 's'} marcada
          {selected.size === 1 ? '' : 's'}
        </span>
        <div className="actions">
          <button type="button" className="btn ghost" onClick={onClear} disabled={!selected.size}>
            Limpiar selección
          </button>
          <button type="button" className="btn primary" onClick={onContinue} disabled={!selected.size}>
            Continuar →
          </button>
        </div>
      </footer>
    </>
  )
}

const normPinyin = (s) =>
  s
    .normalize('NFC')
    .toLowerCase()
    .replace(/v/g, 'ü')
    .replace(/[\s'’]/g, '')
const normHanzi = (s) => s.replace(/\s/g, '')

const PHASES = [
  {
    id: 'pinyin',
    label: 'pinyin',
    placeholder: 'ni3 hao3 → nǐ hǎo (pinyin)',
    check: (input, w) => normPinyin(numbersToTones(input)) === normPinyin(dictionary[w].pinyin),
  },
  {
    id: 'hanzi',
    label: 'hanzi',
    placeholder: 'nihao → 你好 (hanzi)',
    check: (input, w) => normHanzi(input) === w,
  },
]

const PAGE_SIZE = 7

/** Toneless pinyin -> hanzi composition, Microsoft Pinyin style. */
function useIme(comp) {
  const [ime, setIme] = useState(null)
  useEffect(() => {
    loadIme().then(setIme)
  }, [])
  const list = useMemo(() => (ime && comp ? candidates(ime, comp) : []), [ime, comp])
  return { ime, list }
}

function CandidateBar({ comp, list, page, onPick, onPage, loading }) {
  const pageItems = list.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)
  const pages = Math.ceil(list.length / PAGE_SIZE)
  return (
    <motion.div
      className="cand-bar"
      role="listbox"
      aria-label={`Candidatos para ${comp}`}
      initial={{ opacity: 0, y: -8, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -8, scale: 0.98 }}
      transition={{ type: 'spring', stiffness: 600, damping: 32 }}
      onMouseDown={(e) => e.preventDefault()}
    >
      <span className="cand-list">
        {loading && <span className="cand-empty">…</span>}
        {!loading && !pageItems.length && <span className="cand-empty">{comp}</span>}
        {pageItems.map((c, i) => (
          <button
            key={`${page}-${c.word}`}
            type="button"
            role="option"
            aria-selected={i === 0}
            className={`cand${i === 0 ? ' first' : ''}`}
            onClick={() => onPick(c)}
          >
            <span className="cand-n">{i + 1}</span>
            <span lang="zh-CN">{c.word}</span>
          </button>
        ))}
      </span>
      {pages > 1 && (
        <span className="cand-pager">
          <button type="button" aria-label="Anterior" disabled={page === 0} onClick={() => onPage(page - 1)}>
            ◀
          </button>
          <button type="button" aria-label="Siguiente" disabled={page >= pages - 1} onClick={() => onPage(page + 1)}>
            ▶
          </button>
        </span>
      )}
    </motion.div>
  )
}

/** Index of the syllable being spoken, driven by the Chinese clip's currentTime. */
function useSyllablePulse(count) {
  const [active, setActive] = useState(-1)
  const frame = useRef(0)
  useEffect(() => () => cancelAnimationFrame(frame.current), [])
  const follow = useCallback(
    (audio) => {
      cancelAnimationFrame(frame.current)
      const tick = () => {
        const d = audio.duration
        if (audio.paused || audio.ended || !d) return setActive(-1)
        setActive(Math.min(count - 1, Math.floor((audio.currentTime / d) * count)))
        frame.current = requestAnimationFrame(tick)
      }
      tick()
    },
    [count],
  )
  return [active, follow]
}

function Practice({ word, onDone, onProgress, initial, muted, reps, voice, onMiss }) {
  const entry = dictionary[word]
  const chars = [...word]
  const syllables = entry.pinyin.split(' ')
  const [phaseIndex, setPhaseIndex] = useState(() => Math.min(initial?.phaseIndex ?? 0, PHASES.length - 1))
  const [count, setCount] = useState(() => Math.min(initial?.count ?? 0, reps - 1))
  const [input, setInput] = useState('')
  const [comp, setComp] = useState('')
  const [page, setPage] = useState(0)
  const [feedback, setFeedback] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const [misses, setMisses] = useState(0)
  const inputRef = useRef(null)
  const [scope, animate] = useAnimate()
  const [activeSyl, followAudio] = useSyllablePulse(chars.length)
  const { ime, list } = useIme(comp)
  const phase = PHASES[phaseIndex]
  const isHanzi = phase.id === 'hanzi'
  // Hints show on the first try of each word, and again after two misses in a row (until the next correct answer).
  const hideHints = (phaseIndex > 0 || count > 0) && misses < 2

  const speak = useCallback(
    (delay = 0) => {
      if (!muted) playWord(word, entry.meaning, { onZhStart: followAudio, delay, voice })
    },
    [muted, word, entry.meaning, followAudio, voice],
  )

  useEffect(() => {
    inputRef.current?.focus()
  }, [phaseIndex])

  useEffect(() => {
    onProgress?.({ phaseIndex, count })
  }, [onProgress, phaseIndex, count])

  // Play the word as soon as its card appears (only on mount, not on phase change or mute toggle).
  useEffect(() => {
    speak(250)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [word])

  // Preview the new voice right away when it's switched.
  const prevVoice = useRef(voice)
  useEffect(() => {
    if (prevVoice.current === voice) return
    prevVoice.current = voice
    speak()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [voice])

  const submit = (text) => {
    if (!text.trim()) return
    setAttempt((a) => a + 1)
    if (!phase.check(text, word)) {
      if (!muted) sfx.wrong()
      setMisses((m) => m + 1)
      onMiss?.(word)
      speak(180)
      setFeedback('wrong')
      animate(scope.current, { x: [0, -12, 12, -8, 8, -3, 0] }, { duration: 0.4 })
      return
    }
    setInput('')
    setComp('')
    setMisses(0)
    const next = count + 1
    if (next < reps) {
      if (!muted) sfx.correct()
      setCount(next)
      setFeedback('ok')
      animate(scope.current, { scale: [1, 1.03, 1] }, { duration: 0.25 })
      speak(180)
    } else if (phaseIndex + 1 < PHASES.length) {
      if (!muted) sfx.complete()
      setPhaseIndex(phaseIndex + 1)
      setCount(0)
      setFeedback(null)
      speak(350)
    } else {
      if (!muted) sfx.complete()
      onDone()
    }
  }

  const pick = (cand, base = input, raw = comp) => {
    setInput(base + cand.word)
    setComp(raw.slice(cand.end).replace(/^'/, ''))
    setPage(0)
    setFeedback(null)
  }

  const onHanziChange = (e) => {
    const value = e.target.value
    if (e.nativeEvent.isComposing) {
      // A system IME is active: let it work and keep its output as plain text.
      setInput(value)
      setComp('')
      return
    }
    const [, base, letters, trigger] = value.match(/^([\s\S]*?)([a-zA-Z']*)([1-9 ]?)$/)
    const raw = letters.toLowerCase().replace(/^'+/, '')
    setFeedback(null)
    if (trigger && raw) {
      const options = ime ? candidates(ime, raw) : []
      const index = trigger === ' ' ? 0 : page * PAGE_SIZE + Number(trigger) - 1
      if (options[index]) return pick(options[index], base, raw)
    }
    if (trigger === ' ' && !raw) return submit(base)
    setInput(base + (raw ? '' : trigger))
    setComp(raw)
    setPage(0)
  }

  const onPinyinChange = (e) => {
    const el = e.target
    let value = el.value
    const converted = numbersToTones(value)
    if (converted !== value) {
      // Update the DOM synchronously so React sees no diff and the caret stays put.
      const caret = el.selectionStart - (value.length - converted.length)
      el.value = converted
      el.setSelectionRange(caret, caret)
      value = converted
    }
    setInput(value)
    setFeedback(null)
  }

  const onKeyDown = (e) => {
    // Ignore keys while a system Chinese IME is composing.
    if (e.nativeEvent.isComposing || e.keyCode === 229) return
    if (isHanzi && comp) {
      const pages = Math.ceil(list.length / PAGE_SIZE)
      if (e.key === 'Enter') {
        e.preventDefault()
        if (list[0]) pick(list[0])
      } else if (e.key === 'Escape') {
        e.preventDefault()
        setComp('')
      } else if (['=', 'PageDown', 'ArrowDown'].includes(e.key)) {
        e.preventDefault()
        setPage((p) => Math.min(p + 1, Math.max(0, pages - 1)))
      } else if (['-', 'PageUp', 'ArrowUp'].includes(e.key)) {
        e.preventDefault()
        setPage((p) => Math.max(p - 1, 0))
      }
      return
    }
    if (e.key === 'Enter') submit(input)
  }

  const pct = Math.min(1, count / reps) * 100

  return (
    <motion.article
      className={`card practice${hideHints ? ' hide-hints' : ''}`}
      initial={{ opacity: 0, y: 40, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: -80, scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 260, damping: 26 }}
    >
      <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={reps} aria-valuenow={count} aria-label="Progreso">
        <motion.div animate={{ width: `${pct}%` }} transition={{ type: 'spring', stiffness: 220, damping: 22 }} />
      </div>
      <div className="card-meaning">{entry.meaning}</div>
      <div className="ruby" lang="zh-CN" style={{ '--n': chars.length }}>
        {chars.map((ch, i) => (
          <motion.div
            key={i}
            className="ruby-col"
            animate={{
              scale: activeSyl === i ? 1.22 : 1,
              y: activeSyl === i ? -4 : 0,
            }}
            transition={{ type: 'spring', stiffness: 520, damping: 16 }}
          >
            <span className="card-hanzi">{ch}</span>
            <span className="card-pinyin">{syllables[i]}</span>
          </motion.div>
        ))}
      </div>

      <motion.div
        key={phaseIndex}
        className="drill"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 26 }}
      >
        <div className="input-wrap" ref={scope}>
          <AnimatePresence>
            {isHanzi && comp && (
              <CandidateBar
                comp={comp}
                list={list}
                page={page}
                loading={!ime}
                onPick={(c) => {
                  pick(c)
                  inputRef.current?.focus()
                }}
                onPage={setPage}
              />
            )}
          </AnimatePresence>
          <input
            ref={inputRef}
            className={`drill-input${feedback === 'wrong' ? ' wrong' : ''}`}
            lang={isHanzi ? 'zh-CN' : undefined}
            value={isHanzi ? input + comp : input}
            placeholder={phase.placeholder}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            aria-label={`Escribe ${word} en ${phase.label}`}
            onChange={isHanzi ? onHanziChange : onPinyinChange}
            onCompositionEnd={(e) => isHanzi && setInput(e.currentTarget.value)}
            onKeyDown={onKeyDown}
          />
          <button
            type="button"
            className="enter-key"
            onClick={() => {
              if (isHanzi && comp && list[0]) pick(list[0])
              else submit(input)
              inputRef.current?.focus()
            }}
            aria-label="Enviar"
            title="Enviar (Enter)"
            tabIndex={-1}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M20 5v7a3 3 0 0 1-3 3H5" />
              <path d="m9 11-4 4 4 4" />
            </svg>
          </button>
        </div>
        <div className="drill-msg-wrap" role="status">
          <AnimatePresence mode="popLayout">
            {feedback && (
              <motion.p
                key={`${feedback}-${attempt}`}
                className={`drill-msg ${feedback}`}
                initial={{ opacity: 0, scale: 0.4, y: 6 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.8 }}
                transition={{ type: 'spring', stiffness: 700, damping: 18 }}
              >
                {feedback === 'wrong' ? 'Incorrecto, inténtalo de nuevo.' : '¡Bien!'}
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </motion.article>
  )
}

const PREFS_KEY = 'leccion8-practice-prefs'

// v2: default reps 20 → 5. v3: hint modes (removed in v4; hints now always follow the first-try rule). v5: shuffle on by default.
const PREFS_VERSION = 5

const VOICES = {
  female: { next: 'male', label: 'Voz femenina (cambiar a masculina)' },
  male: { next: 'female', label: 'Voz masculina (cambiar a femenina)' },
}

function loadPrefs() {
  const defaults = { v: PREFS_VERSION, muted: false, shuffle: true, reps: DEFAULT_REPS, voice: 'female' }
  try {
    const saved = JSON.parse(localStorage.getItem(PREFS_KEY)) ?? {}
    if (!saved.v || saved.v < 2) delete saved.reps
    delete saved.hideHints
    delete saved.hints
    if (!saved.v || saved.v < 5) delete saved.shuffle
    if (!VOICES[saved.voice]) delete saved.voice
    return { ...defaults, ...saved, v: PREFS_VERSION }
  } catch {
    return defaults
  }
}

function shuffled(list) {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

const SESSION_KEY = 'leccion8-session'

// Restores a saved session, adapting it if the selected words changed since it was saved.
function loadSession(words, shuffle) {
  const fresh = { order: shuffle ? shuffled(words) : words, index: 0, current: null, errors: {} }
  try {
    const saved = JSON.parse(localStorage.getItem(SESSION_KEY))
    if (!saved?.order?.length) return fresh
    const done = saved.order.slice(0, saved.index).filter((w) => words.includes(w))
    const pending = saved.order.slice(saved.index).filter((w) => words.includes(w))
    const added = words.filter((w) => !saved.order.includes(w))
    const order = [...done, ...pending, ...(shuffle ? shuffled(added) : added)]
    if (done.length >= order.length) return fresh
    const current = order[done.length] === saved.order[saved.index] ? saved.current : null
    return { order, index: done.length, current, errors: saved.errors ?? {} }
  } catch {
    return fresh
  }
}

const ICONS = {
  trash: (
    <>
      <path d="M3 6h18" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
      <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <path d="M10 11v6M14 11v6" />
    </>
  ),
  save: (
    <>
      <path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" />
      <path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7" />
      <path d="M7 3v4a1 1 0 0 0 1 1h7" />
    </>
  ),
  shuffle: (
    <>
      <path d="m18 14 4 4-4 4" />
      <path d="m18 2 4 4-4 4" />
      <path d="M2 18h1.4c1.3 0 2.5-.6 3.3-1.7l6.1-8.6c.7-1.1 2-1.7 3.3-1.7H22" />
      <path d="M2 6h1.9c1.5 0 2.9.9 3.6 2.2" />
      <path d="M22 18h-5.9c-1.3 0-2.6-.7-3.3-1.8l-.5-.8" />
    </>
  ),
  sound: (
    <>
      <path d="M11 5 6 9H3v6h3l5 4V5z" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7" />
      <path d="M18.5 5.5a9 9 0 0 1 0 13" />
    </>
  ),
  muted: (
    <>
      <path d="M11 5 6 9H3v6h3l5 4V5z" />
      <path d="m16 9 6 6" />
      <path d="m22 9-6 6" />
    </>
  ),
  female: (
    <>
      <circle cx="12" cy="9" r="6" />
      <path d="M12 15v7M9 19h6" />
    </>
  ),
  male: (
    <>
      <circle cx="10" cy="14" r="6" />
      <path d="M14.2 9.8 21 3M15 3h6v6" />
    </>
  ),
}

function IconButton({ icon, label, active, badge, onClick }) {
  return (
    <button
      type="button"
      className={`icon-btn${active ? ' active' : ''}`}
      onClick={onClick}
      aria-label={label}
      title={label}
      aria-pressed={active}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {ICONS[icon]}
      </svg>
      {badge && (
        <span className="badge" aria-hidden="true">
          {badge}
        </span>
      )}
    </button>
  )
}

function RepsMenu({ value, onChange }) {
  const [open, setOpen] = useState(false)
  const [custom, setCustom] = useState('')
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return
    const close = (e) => {
      if (!ref.current?.contains(e.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [open])

  const pick = (n) => {
    onChange(n)
    setOpen(false)
  }

  const submitCustom = (e) => {
    e.preventDefault()
    const n = Math.floor(Number(custom))
    if (n >= 1 && n <= 200) {
      pick(n)
      setCustom('')
    }
  }

  return (
    <div className="reps" ref={ref}>
      <button
        type="button"
        className={`icon-btn reps-btn${open ? ' active' : ''}`}
        onClick={() => setOpen(!open)}
        aria-label={`Repeticiones: ${value}`}
        title={`Repeticiones: ${value}`}
        aria-expanded={open}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11" />
        </svg>
        <span className="badge">{value}</span>
      </button>
      {open && (
        <div className="reps-menu" role="menu">
          {REPS_OPTIONS.map((n) => (
            <button
              key={n}
              type="button"
              role="menuitemradio"
              aria-checked={value === n}
              className={value === n ? 'on' : ''}
              onClick={() => pick(n)}
            >
              {n}
            </button>
          ))}
          <form onSubmit={submitCustom}>
            <input
              type="number"
              min="1"
              max="200"
              inputMode="numeric"
              placeholder="Otro"
              aria-label="Repeticiones personalizadas"
              value={custom}
              onChange={(e) => setCustom(e.target.value)}
            />
          </form>
        </div>
      )}
    </div>
  )
}

function ConfirmDialog({ title, message, confirmLabel, onConfirm, onCancel }) {
  const confirmRef = useRef(null)

  useEffect(() => {
    confirmRef.current?.focus()
    const onKey = (e) => e.key === 'Escape' && onCancel()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onCancel])

  return (
    <motion.div
      className="dialog-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={(e) => e.target === e.currentTarget && onCancel()}
    >
      <motion.div
        className="dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
        aria-describedby="dialog-msg"
        initial={{ opacity: 0, scale: 0.9, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 8 }}
        transition={{ type: 'spring', stiffness: 420, damping: 28 }}
      >
        <h2 id="dialog-title">{title}</h2>
        <p id="dialog-msg">{message}</p>
        <div className="actions center">
          <button type="button" className="btn ghost" onClick={onCancel}>
            Cancelar
          </button>
          <button ref={confirmRef} type="button" className="btn primary" onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </motion.div>
    </motion.div>
  )
}

/** Words sorted by mistakes (most first); words without mistakes are only counted. */
function ErrorSummary({ words, errors }) {
  const missed = words.filter((w) => errors[w] > 0).sort((a, b) => errors[b] - errors[a])
  const perfect = words.length - missed.length
  if (!missed.length) return <p className="summary-perfect">Sin errores en ninguna palabra 🎯</p>
  const max = errors[missed[0]]
  return (
    <section className="summary" aria-label="Palabras con más errores">
      <h2>Palabras con más errores</h2>
      <ol className="summary-list">
        {missed.map((w, i) => (
          <motion.li
            key={w}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 + i * 0.06, type: 'spring', stiffness: 300, damping: 24 }}
          >
            <span className="summary-hanzi" lang="zh-CN">
              {w}
            </span>
            <span className="summary-info">
              <span className="summary-pinyin">{dictionary[w].pinyin}</span>
              <span className="summary-meaning">{dictionary[w].meaning}</span>
            </span>
            <span className="summary-bar" aria-hidden="true">
              <motion.span
                initial={{ width: 0 }}
                animate={{ width: `${(errors[w] / max) * 100}%` }}
                transition={{ delay: 0.45 + i * 0.06, type: 'spring', stiffness: 160, damping: 22 }}
              />
            </span>
            <span className="summary-count">
              {errors[w]} {errors[w] === 1 ? 'error' : 'errores'}
            </span>
          </motion.li>
        ))}
      </ol>
      {perfect > 0 && (
        <p className="summary-perfect">
          {perfect} {perfect === 1 ? 'palabra' : 'palabras'} sin errores 🎯
        </p>
      )}
    </section>
  )
}

function Flashcards({ words, onBack }) {
  const [prefs, setPrefs] = useState(loadPrefs)
  const [session] = useState(() => loadSession(words, prefs.shuffle))
  const [index, setIndex] = useState(session.index)
  const [order, setOrder] = useState(session.order)
  const progress = useRef(session.current)
  const [resume, setResume] = useState(session.current)
  const [run, setRun] = useState(0)
  const [askRestart, setAskRestart] = useState(false)
  const [errors, setErrors] = useState(session.errors)
  const onMiss = useCallback((w) => setErrors((e) => ({ ...e, [w]: (e[w] ?? 0) + 1 })), [])
  const closeDialog = useCallback(() => setAskRestart(false), [])
  const finished = index >= order.length

  const onProgress = useCallback((p) => {
    progress.current = p
  }, [])

  useEffect(() => {
    if (finished) localStorage.removeItem(SESSION_KEY)
  }, [finished])

  const saveAndExit = () => {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ order, index, current: progress.current, errors }))
    stopAudio()
    onBack()
  }

  useEffect(() => {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs))
    if (prefs.muted) stopAudio()
  }, [prefs])

  const toggle = (key) => setPrefs((p) => ({ ...p, [key]: !p[key] }))

  // Shuffles the pending words (current one included); finished words stay put.
  const reshuffle = () => {
    const pending = order.slice(index)
    const next = shuffled(pending)
    if (next.length > 1 && next[0] === pending[0]) {
      const j = 1 + Math.floor(Math.random() * (next.length - 1))
      ;[next[0], next[j]] = [next[j], next[0]]
    }
    setOrder([...order.slice(0, index), ...next])
    setPrefs((p) => ({ ...p, shuffle: true }))
  }

  const unshuffle = () => {
    const done = order.slice(0, index)
    setOrder([...done, ...words.filter((w) => !done.includes(w))])
    setPrefs((p) => ({ ...p, shuffle: false }))
  }

  const restart = () => {
    localStorage.removeItem(SESSION_KEY)
    progress.current = null
    setResume(null)
    setErrors({})
    setOrder(prefs.shuffle ? shuffled(words) : words)
    setIndex(0)
    setRun((r) => r + 1)
  }

  const confirmRestart = () => {
    setAskRestart(false)
    stopAudio()
    restart()
  }

  return (
    <MotionConfig reducedMotion="user">
      <main className="practice-wrap">
        {!finished && (
          <div className="left-tools">
            <IconButton icon="trash" label="Reiniciar progreso" onClick={() => setAskRestart(true)} />
            <div className="word-count" aria-label={`Palabra ${index + 1} de ${order.length}`}>
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={index}
                  initial={{ y: 12, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -12, opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                >
                  {index + 1}
                </motion.span>
              </AnimatePresence>
              <span className="word-count-total">/ {order.length}</span>
            </div>
          </div>
        )}
        <div className="tools">
          <IconButton
            icon="shuffle"
            label={prefs.shuffle ? 'Volver al orden normal' : 'Orden aleatorio'}
            active={prefs.shuffle}
            onClick={prefs.shuffle ? unshuffle : reshuffle}
          />
          <RepsMenu value={prefs.reps} onChange={(reps) => setPrefs((p) => ({ ...p, reps }))} />
          <IconButton
            icon={prefs.muted ? 'muted' : 'sound'}
            label={prefs.muted ? 'Activar sonido' : 'Silenciar'}
            active={!prefs.muted}
            onClick={() => toggle('muted')}
          />
          <IconButton
            icon={prefs.voice}
            label={VOICES[prefs.voice].label}
            onClick={() => setPrefs((p) => ({ ...p, voice: VOICES[p.voice].next }))}
          />
          <IconButton icon="save" label="Guardar progreso y volver a las frases" onClick={saveAndExit} />
        </div>
        <AnimatePresence mode="wait">
          {finished ? (
            <motion.div
              key="done"
              className="card practice done"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: 'spring', stiffness: 260, damping: 20 }}
            >
              <motion.div
                className="done-emoji"
                initial={{ scale: 0, rotate: -30 }}
                animate={{ scale: [0, 1.4, 1], rotate: [-30, 12, 0] }}
                transition={{ duration: 0.7, delay: 0.15 }}
              >
                🎉
              </motion.div>
              <p>¡Terminaste todas las palabras!</p>
              <ErrorSummary words={order} errors={errors} />
              <div className="actions center">
                <button type="button" className="btn ghost" onClick={restart}>
                  Repetir
                </button>
                <button type="button" className="btn primary" onClick={onBack}>
                  Volver a las frases
                </button>
              </div>
            </motion.div>
          ) : (
            <Practice
              key={`${run}-${order[index]}-${index}`}
              word={order[index]}
              muted={prefs.muted}
              voice={prefs.voice}
              reps={prefs.reps}
              initial={index === session.index ? resume : null}
              onProgress={onProgress}
              onMiss={onMiss}
              onDone={() => {
                progress.current = null
                setIndex(index + 1)
              }}
            />
          )}
        </AnimatePresence>
        <AnimatePresence>
          {askRestart && (
            <ConfirmDialog
              title="¿Reiniciar progreso?"
              message="Volverás a la primera palabra y se borrará el progreso guardado."
              confirmLabel="Reiniciar"
              onConfirm={confirmRestart}
              onCancel={closeDialog}
            />
          )}
        </AnimatePresence>
      </main>
    </MotionConfig>
  )
}

export default function App() {
  const [selected, setSelected] = useState(loadSelection)
  const [page, setPage] = useState('reader')

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...selected]))
  }, [selected])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [page])

  const toggle = (word) =>
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(word)) next.delete(word)
      else next.add(word)
      return next
    })

  const words = useMemo(() => wordOrder.filter((w) => selected.has(w)), [selected])

  return page === 'cards' ? (
    <Flashcards words={words} onBack={() => setPage('reader')} />
  ) : (
    <Reader selected={selected} onToggle={toggle} onClear={() => setSelected(new Set())} onContinue={() => setPage('cards')} />
  )
}
