'use client'

import Link from 'next/link'
import { useEffect, useRef } from 'react'
import Logo from '@/components/Logo'
import { pending, type Project } from '@/lib/guide/project'
import { reportText } from '@/lib/guide/observations'
import { Arrow } from '../Editorial'
import { ModelNotice, useGuide } from './Session'
import Entry from './Entry'
import DecisionMap from './DecisionMap'
import { Library, ProjectControls } from './Library'
import Decision from './Decision'
import { History } from './History'
import editorial from '../../editorial.module.css'
import styles from './workspace.module.css'

function Waiting({ project }: { project: Project }) {
  const { book, busy, error } = useGuide()
  const last = project.evidence.at(-1)!
  return (
    <div className={styles.flow}>
      <h1>{busy ? 'Working through it…' : 'Your last step is here.'}</h1>
      <blockquote>{reportText(last)}</blockquote>
      {busy ? (
        <button className={styles.textButton} onClick={() => book.cancel()}>
          Cancel
        </button>
      ) : (
        <>
          <p>{error || 'Ready when you are. You can continue from this entry.'}</p>
          {project.mode === 'live' && (
            <p className={styles.small}>
              <ModelNotice />
            </p>
          )}
          <div className={styles.actions}>
            <button className={editorial.button} onClick={() => book.run()}>
              Try again <Arrow direction="right" />
            </button>
            {project.mode === 'live' && (
              <button
                className={styles.textButton}
                onClick={() => book.run(undefined, 'worksheet')}
              >
                Use self-guided worksheet
              </button>
            )}
          </div>
        </>
      )}
    </div>
  )
}

export default function Workspace() {
  const { book, item, ready, selected, busy, error, setDraft, storageError } = useGuide()
  const main = useRef<HTMLElement>(null)
  const p = item?.project
  const last = p?.decisions.at(-1)
  const awaiting = p && pending(p)

  useEffect(() => {
    if (!ready) return
    const target = main.current?.querySelector('h1')
    if (target) {
      target.tabIndex = -1
      target.focus({ preventScroll: true })
    }
    window.scrollTo(0, 0)
  }, [selected, ready, last?.id, awaiting])

  return (
    <div className={`${editorial.spread} ${styles.workspace}`}>
      <header className={editorial.header}>
        <a
          className={editorial.skip}
          href="#workspace"
          onClick={event => {
            event.preventDefault()
            main.current?.focus()
          }}
        >
          Skip to content
        </a>
        <Link className={editorial.logo} aria-label="Tisacode home" href="/">
          <Logo aria-hidden="true" />
        </Link>
        <nav aria-label="Guide" className={editorial.nav}>
          <Link href="/" className={p ? styles.homeLink : undefined}>
            Home
          </Link>
          {p && (
            <button
              type="button"
              className={styles.mapLink}
              onClick={() => {
                const map = document.getElementById('decision-map')
                map?.focus()
                map?.scrollIntoView()
              }}
            >
              Map ↓
            </button>
          )}
          <button type="button" onClick={() => book.select('projects')}>
            Projects
          </button>
          {selected !== 'new' && (
            <button
              type="button"
              onClick={() => {
                setDraft('')
                book.select('new')
              }}
            >
              New +
            </button>
          )}
        </nav>
      </header>
      <main id="workspace" ref={main} tabIndex={-1} className={`${editorial.copy} ${styles.main}`}>
        <div role="status" className="sr-only" aria-live="polite" aria-atomic="true">
          {busy
            ? 'Preparing your next step.'
            : error || (last && !awaiting ? 'Your guide has been updated.' : '')}
        </div>
        {!ready ? (
          <p role="status">Opening your workspace…</p>
        ) : selected === 'projects' ? (
          <Library />
        ) : !p || !item ? (
          <Entry direct />
        ) : (
          <div key={p.id} className={styles.page}>
            <ProjectControls project={p} save={item.save} />
            {(storageError || item.save === 'failed') && (
              <p role="alert" className={styles.warning}>
                Saving is unavailable or another tab has changed this project. Export a backup
                before leaving.
              </p>
            )}
            {error && !awaiting && <p role="alert">{error}</p>}
            <div aria-busy={busy}>
              {awaiting || !last ? (
                <Waiting project={p} />
              ) : (
                <Decision key={last.id} project={p} decision={last} />
              )}
            </div>
            {!busy && <History project={p} />}
          </div>
        )}
      </main>
      <DecisionMap key={p?.id + '-' + last?.id} project={p} />
    </div>
  )
}
