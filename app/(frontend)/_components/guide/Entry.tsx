'use client'

import { useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Arrow, Label } from '../Editorial'
import { ModelNotice, useGuide } from './Session'
import Dictation from './Dictation'
import editorial from '../../editorial.module.css'
import styles from './entry.module.css'

const examples = [
  ['Start a business', 'I want to build an app to fill cancelled padel courts.'],
  ['Fix a product', 'Learners finish our first lesson but rarely come back.'],
  [
    'Save time',
    'We check 150 delivery slips a week by hand. Could we cut eight minutes per slip to two minutes?',
  ],
]

export default function Entry({ direct = false }: { direct?: boolean }) {
  const { book, draft, setDraft, provider, draftProvider, ready, items } = useGuide()
  const live = provider && (draftProvider === undefined || draftProvider === provider)
  const router = useRouter()
  const field = useRef<HTMLTextAreaElement>(null)
  const starting = useRef(false)
  const enter = () => {
    if (!direct) router.push('/guide')
  }
  function edit(text: string) {
    setDraft(text)
    field.current?.focus()
    requestAnimationFrame(() => field.current?.setSelectionRange(text.length, text.length))
  }

  return (
    <section className={`${editorial.intro} ${styles.entry}`}>
      <Label>Free product guide</Label>
      <h1 id="idea-title">
        What are you trying to make{' '}
        <span className={editorial.underline}>
          happen
          <svg viewBox="0 0 225 15" preserveAspectRatio="none" aria-hidden="true">
            <path d="M3 12C55 4 151 1 221 6" />
          </svg>
        </span>
        ?
      </h1>
      <p>
        A business you want to start. A product nobody comes back to. Something your team still does
        by hand. Start wherever you are.
      </p>
      <form
        onSubmit={e => {
          e.preventDefault()
          if (!draft.trim()) return field.current?.focus()
          if (starting.current || !ready) return
          starting.current = true
          book.start(draft, live ? 'live' : 'worksheet')
          enter()
        }}
      >
        <div className={styles.composer}>
          <textarea
            ref={field}
            aria-labelledby="idea-title"
            aria-describedby="privacy"
            required
            maxLength={2400}
            value={draft}
            onChange={e => setDraft(e.target.value)}
            placeholder="I’d like to…"
            rows={3}
          />
          <div className={styles.controls}>
            <Dictation
              insert={text => edit((draft.trimEnd() + ' ' + text).trim().slice(0, 2400))}
            />
            <button className={editorial.button} type="submit" disabled={!ready}>
              Find my first step <Arrow direction="right" />
            </button>
          </div>
        </div>
        <div className={styles.privacy} id="privacy">
          {live ? (
            <ModelNotice />
          ) : (
            'Self-guided worksheet. Your work stays in this tab unless you save it.'
          )}
          {draft.length >= 2100 && (
            <span role="status"> {2400 - draft.length} characters left.</span>
          )}
        </div>
      </form>
      <div className={styles.examples}>
        <div className={editorial.mono}>Try an example · Edit it freely</div>
        {examples.map(([label, text]) => (
          <button key={label} type="button" onClick={() => edit(text)}>
            <span>{label}</span>
            <span>{text.split('. ')[0].replace(/\.?$/, '.')}</span>
            <Arrow />
          </button>
        ))}
      </div>
      <div className={styles.options}>
        {items.length > 0 && (
          <button
            type="button"
            onClick={() => {
              book.select('projects')
              enter()
            }}
          >
            Already started? Open projects
          </button>
        )}
        <button
          disabled={!ready}
          type="button"
          onClick={() => {
            if (starting.current) return
            starting.current = true
            book.start(examples[0][1], 'sample')
            enter()
          }}
        >
          Try the worked sample <Arrow direction="right" />
        </button>
        {!items.length && (
          <button
            type="button"
            onClick={() => {
              book.select('projects')
              enter()
            }}
          >
            Import a backup
          </button>
        )}
      </div>
    </section>
  )
}
