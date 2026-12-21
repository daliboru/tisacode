import { useRef, useState, type ChangeEvent } from 'react'
import { maxBackupBytes, rename, type Project } from '@/lib/guide/project'
import { Arrow, Label } from '../Editorial'
import { useGuide } from './Session'
import editorial from '../../editorial.module.css'
import styles from './workspace.module.css'

export function download(text: string, extension: 'json' | 'md') {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(
    new Blob([text], {
      type: extension === 'json' ? 'application/json' : 'text/markdown;charset=utf-8',
    }),
  )
  link.download = `tisacode-${extension === 'json' ? 'backup' : 'brief'}.${extension}`
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 10000)
}
function exportJSON(p: Project) {
  download(JSON.stringify(p), 'json')
}

const modes = { sample: 'Worked sample', worksheet: 'Self-guided worksheet', live: 'Live guide' }
const saveNames = {
  temporary: 'This tab only',
  saving: 'Saving…',
  saved: 'Saved here',
  failed: 'Save failed',
}
const retention =
  'Saving is optional. Anyone using this browser profile can open saved projects. Clearing site data removes them. Export a JSON backup to move to another device.'

export function ProjectControls({
  project: p,
  save,
}: {
  project: Project
  save: keyof typeof saveNames
}) {
  const { book, busy } = useGuide()
  const settings = useRef<HTMLDetailsElement>(null)

  return (
    <div className={styles.project}>
      <div className={styles.meta}>
        <span>{modes[p.mode]}</span>
        <span role="status">{saveNames[save]}</span>
        {save !== 'saved' && save !== 'saving' && (
          <button type="button" className={styles.textButton} onClick={() => book.save()}>
            Save on device
          </button>
        )}
      </div>
      <details ref={settings} className={styles.settings}>
        <summary>{p.name}</summary>
        <div className={styles.flow}>
          <form
            method="post"
            onSubmit={e => {
              e.preventDefault()
              const name = String(new FormData(e.currentTarget).get('title') ?? '')
              if (name.trim()) {
                book.change(rename(p, name))
                settings.current!.open = false
              }
            }}
          >
            <label>
              Project name
              <input
                key={p.name}
                name="title"
                type="text"
                defaultValue={p.name}
                maxLength={100}
                required
              />
            </label>
            <button className={styles.textButton} disabled={busy}>
              Rename
            </button>
          </form>
          <p>{retention}</p>
          {save === 'saved' && (
            <button
              type="button"
              className={styles.textButton}
              disabled={busy}
              onClick={() => book.remove(p.id, true)}
            >
              Remove saved copy and keep in this tab
            </button>
          )}
          <button type="button" className={styles.textButton} onClick={() => exportJSON(p)}>
            Export JSON backup
          </button>
          <p>
            {p.mode === 'live'
              ? 'Live guidance can be wrong. Verify important claims.'
              : 'This is a local exercise with preset prompts and rules. Check the fit and edit the draft.'}
          </p>
        </div>
      </details>
    </div>
  )
}

export function Library() {
  const { book, items, draft, setDraft, storageError, error } = useGuide()
  const [confirm, setConfirm] = useState('')
  const [invalid, setInvalid] = useState(false)

  async function importFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    event.target.value = ''
    try {
      if (file.size > maxBackupBytes) throw new Error()
      book.import(await file.text())
    } catch {
      setInvalid(true)
    }
  }
  return (
    <div className={`${styles.page} ${styles.flow}`}>
      <Label>Project library</Label>
      <h1>Your projects.</h1>
      <p>{retention}</p>
      {storageError && (
        <p role="alert">
          Device storage is unavailable. You can work in this tab and export a backup.
        </p>
      )}
      {error && <p role="alert">{error}</p>}
      <div>
        {items.length === 0 && <p>No projects here yet.</p>}
        {[...items]
          .sort((a, b) => b.project.updatedAt.localeCompare(a.project.updatedAt))
          .map(({ project: p, save }) => (
            <div className={styles.row} key={p.id}>
              <button className={styles.open} onClick={() => book.select(p.id)}>
                {p.name} <Arrow direction="right" />
              </button>
              <p className={styles.small}>
                {modes[p.mode]} · {saveNames[save]} · {p.updatedAt.slice(0, 10)}
              </p>
              <div className={styles.actions}>
                {confirm === p.id ? (
                  <>
                    <p>Delete this project and its history from this browser?</p>
                    <button onClick={() => setConfirm('')} className={styles.textButton}>
                      Keep project
                    </button>
                    <button
                      onClick={() => {
                        if (p.evidence.some(e => e.kind === 'brief' && e.text === draft.trim()))
                          setDraft('')
                        void book.remove(p.id)
                      }}
                      className={styles.textButton}
                    >
                      Confirm delete
                    </button>
                  </>
                ) : (
                  <>
                    <button className={styles.textButton} onClick={() => exportJSON(p)}>
                      Export JSON backup
                    </button>
                    <button className={styles.textButton} onClick={() => setConfirm(p.id)}>
                      Delete
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
      </div>
      <button
        className={editorial.button}
        onClick={() => {
          setDraft('')
          book.select('new')
        }}
      >
        New project <Arrow direction="right" />
      </button>
      <label className={styles.upload}>
        Import a JSON backup
        <small>Opens a separate copy in this tab. Only open files you trust.</small>
        <input type="file" accept=".json,application/json" onChange={importFile} />
      </label>
      {invalid && (
        <p role="alert">
          Couldn’t open this backup. Choose an intact version 1 project under 5 MB.
        </p>
      )}
    </div>
  )
}
