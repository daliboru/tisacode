import { useRef, useState } from 'react'
import ContactForm from '@/components/ContactForm'
import { markdown } from '@/lib/guide/brief'
import { actionSchema, type Plan, type ProposedAction } from '@/lib/guide/contracts'
import { brief, editDocument, type Deliverable, type Project } from '@/lib/guide/project'
import { Arrow } from '../Editorial'
import { useGuide } from './Session'
import { download } from './Library'
import editorial from '../../editorial.module.css'
import styles from './workspace.module.css'

export function Copy({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [status, setStatus] = useState('')
  return (
    <div className={styles.actions}>
      <button
        type="button"
        className={styles.textButton}
        disabled={!text}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text)
            setStatus('Copied')
          } catch {
            setStatus('Select the text and copy it manually.')
          }
        }}
      >
        {label}
      </button>
      <span role="status" className={styles.small}>
        {status}
      </span>
    </div>
  )
}

const fields = [
  ['purpose', 'Purpose'],
  ['inputs', 'Inputs'],
  ['output', 'Intended output'],
  ['successCheck', 'Success check'],
  ['permission', 'Permission required'],
] as const

function ActionForm({ value, save }: { value: ProposedAction; save: (v: ProposedAction) => void }) {
  const [draft, setDraft] = useState(value)
  const [message, setMessage] = useState('')
  return (
    <details className={styles.fold}>
      <summary>Edit the proposed action</summary>
      <form
        onSubmit={e => {
          e.preventDefault()
          const result = actionSchema.safeParse(draft)
          if (result.success) {
            save(result.data)
            setMessage('Draft updated.')
          }
        }}
      >
        <p className={styles.small}>This stays a draft for you to carry out.</p>
        {fields.map(([key, label]) => (
          <label key={key}>
            {label}
            <textarea
              required
              maxLength={actionSchema.shape[key].maxLength!}
              rows={2}
              value={draft[key]}
              onChange={e => {
                setDraft({ ...draft, [key]: e.target.value })
                setMessage('')
              }}
            />
          </label>
        ))}
        <button className={styles.textButton}>Update action</button>{' '}
        <span role="status">{message}</span>
      </form>
    </details>
  )
}

export function Draft({ project, doc }: { project: Project; doc: Deliverable }) {
  const { book } = useGuide()
  function update(patch: Partial<Deliverable>) {
    book.change(editDocument(project, { ...doc, ...patch }))
  }
  return (
    <section className={styles.draft} aria-label="Your draft">
      <div className={editorial.mono}>Yours to edit</div>
      <h2>{doc.title}</h2>
      <textarea
        aria-label="Editable draft"
        rows={Math.min(12, Math.max(5, doc.text.split('\n').length + 2))}
        value={doc.text}
        maxLength={6000}
        onChange={e => update({ text: e.target.value })}
      />
      <Copy text={doc.text} label="Copy draft" />
      {doc.action && <ActionForm value={doc.action} save={action => update({ action })} />}
    </section>
  )
}

export function Handover({ project: p, plan }: { project: Project; plan: Plan }) {
  const [contact, setContact] = useState(false)
  const [showBrief, setShowBrief] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const text = showBrief ? markdown(p) : ''
  const summary = `I’m working on this\n${brief(p).text}\n\nI’m considering this step\n${plan.move}\n\nCould you help me check the assumption behind it?`
  return (
    <div className={styles.handover}>
      <details className={styles.fold} onToggle={event => setShowBrief(event.currentTarget.open)}>
        <summary>Take the Markdown brief</summary>
        {showBrief && (
          <>
            <p className={styles.small}>
              Includes earlier entries and corrections. Check it before sharing.
            </p>
            <textarea aria-label="Markdown brief" readOnly rows={10} value={text} />
            <div className={styles.actions}>
              <Copy text={text} label="Copy brief" />
              <button className={styles.textButton} onClick={() => download(text, 'md')}>
                Download .md
              </button>
            </div>
          </>
        )}
      </details>
      <div className={styles.actions}>
        <button className={styles.textButton} onClick={() => download(JSON.stringify(p), 'json')}>
          Export JSON backup
        </button>
        <button
          className={styles.textButton}
          onClick={() => {
            setContact(true)
            dialog.current?.showModal()
          }}
        >
          Ask Dalibor <Arrow />
        </button>
      </div>
      <dialog
        ref={dialog}
        className={styles.contact}
        onClose={() => setContact(false)}
        aria-labelledby="ask-title"
      >
        <button className={styles.textButton} onClick={() => dialog.current?.close()}>
          Close
        </button>
        <h2 id="ask-title">Ask Dalibor</h2>
        <p>
          Only the email and message below go to Tisacode via Formspree when you press Send message.
          Edit or remove anything you want to keep private.
        </p>
        {contact && <ContactForm summary={summary} />}
      </dialog>
    </div>
  )
}
