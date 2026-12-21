import { useState } from 'react'
import type { Evidence } from '@/lib/guide/contracts'
import { sourceFor } from '@/lib/guide/notes'
import { reportText } from '@/lib/guide/observations'
import { ObservationFields, readMeasures } from './ObservationFields'
import { comparison, facts, type Decision, type Project } from '@/lib/guide/project'
import { ModelNotice, providerName, useGuide } from './Session'
import { Draft } from './Handover'
import styles from './workspace.module.css'

export function Explain({ decision: d, project: p }: { decision: Decision; project: Project }) {
  const a = d.advice
  const f = a.frame
  return (
    <details className={styles.fold}>
      <summary>Why this advice?</summary>
      <div className={styles.flow}>
        {d.model === 'user' && (
          <p>You chose the test. The earlier considerations below may need updating.</p>
        )}
        {a.kind === 'revise' && <p>{a.rationale}</p>}
        {a.kind !== 'clarify' && <p>{f.insight}</p>}
        <dl>
          <dt>Goal</dt>
          <dd>{f.goal}</dd>
          <dt>Who feels it</dt>
          <dd>{f.affected}</dd>
          <dt>Who decides</dt>
          <dd>{f.decider}</dd>
          <dt>Current workaround</dt>
          <dd>{f.workaround}</dd>
          <dt>Working assumption</dt>
          <dd>{f.assumption}</dd>
          <dt>Still unknown</dt>
          <dd>{f.unknown}</dd>
          {a.kind !== 'clarify' && (
            <>
              <dt>Nearest alternative</dt>
              <dd>{a.alternative}</dd>
              <dt>Strongest objection</dt>
              <dd>{a.objection}</dd>
              <dt>What would change the call</dt>
              <dd>{a.reverseIf}</dd>
            </>
          )}
        </dl>
        <div>
          <h3>Evidence you supplied</h3>
          {p.evidence
            .filter(e => a.evidenceIds.includes(e.id))
            .map(e => (
              <blockquote key={e.id}>{reportText(e)}</blockquote>
            ))}
        </div>
        {a.sourceIds.length > 0 && (
          <div>
            <h3>Practice behind the advice</h3>
            <p className={styles.small}>
              These general principles don’t establish anything about your business.
            </p>
            {a.sourceIds.map(id => {
              const note = sourceFor(id)
              if (!note) return null
              const source = note.source
              return (
                <div key={id} className={styles.row}>
                  {source.kind === 'local' ? (
                    <b>{source.title}</b>
                  ) : (
                    <a
                      className={styles.textButton}
                      target="_blank"
                      rel="noopener noreferrer"
                      href={source.url}
                    >
                      {source.kind === 'external' && source.author + ' · '}
                      {source.title} ↗
                    </a>
                  )}
                  {source.kind === 'case' && (
                    <p>
                      <b>Documented</b> {source.documented}
                    </p>
                  )}
                  <p>
                    <b>Application</b> {note.principle}
                  </p>
                  <p>
                    <b>Limit</b> {note.limit}
                  </p>
                </div>
              )
            })}
          </div>
        )}
        <p className={styles.small}>
          {d.provider && providerName[d.provider] + ' · '}
          {d.model} · {d.prompt} · {d.knowledge}
        </p>
      </div>
    </details>
  )
}

function Correct({ project: p, entry: e }: { project: Project; entry: Evidence }) {
  const { book } = useGuide()
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState(e.text)
  if (!editing)
    return (
      <button className={styles.textButton} onClick={() => setEditing(true)}>
        {e.kind === 'unknown' ? 'Add an answer' : 'Correct ' + e.kind}
      </button>
    )
  return (
    <form
      className={styles.flow}
      method="post"
      onSubmit={event => {
        event.preventDefault()
        const measures = e.kind === 'result' ? readMeasures(event.currentTarget) : undefined
        void book.run({
          kind: e.kind === 'unknown' ? 'answer' : e.kind,
          text,
          supersedes: e.id,
          measures,
        })
      }}
    >
      <label>
        {e.kind === 'unknown' ? 'Your answer' : 'Corrected ' + e.kind}
        <textarea
          rows={3}
          value={text}
          required
          maxLength={2400}
          onChange={event => setText(event.target.value)}
        />
      </label>
      {p.mode === 'live' && (
        <p className={styles.small}>
          <ModelNotice />
        </p>
      )}
      {e.kind === 'result' && <ObservationFields initial={e.measures} />}
      <div className={styles.actions}>
        <button
          className={styles.textButton}
          disabled={!text.trim() || (text.trim() === e.text && e.kind !== 'result')}
        >
          Apply correction
        </button>
        <button type="button" className={styles.textButton} onClick={() => setEditing(false)}>
          Cancel
        </button>
      </div>
    </form>
  )
}

export function History({ project: p }: { project: Project }) {
  const active = facts(p)
  const [showPast, setShowPast] = useState(false)
  const earlier = p.decisions.slice(0, -1).reverse()
  return (
    <div className={styles.history}>
      <details className={styles.fold}>
        <summary>Review or correct your entries</summary>
        {p.evidence
          .slice()
          .reverse()
          .map(e => (
            <div className={styles.row} key={e.id}>
              <p className={styles.small}>
                {e.at.slice(0, 10)} · {e.origin === 'sample' ? 'Sample' : 'You'} · {e.kind}
                {e.supersedes && ' · correction'}
                {!active.includes(e) && ' · superseded'}
              </p>
              {e.question && <p>{e.question}</p>}
              <blockquote>{reportText(e)}</blockquote>
              {active.includes(e) && e.kind !== 'skip' && <Correct entry={e} project={p} />}
            </div>
          ))}
      </details>
      {earlier.some(d => d.advice.kind !== 'clarify') && (
        <details className={styles.fold} onToggle={event => setShowPast(event.currentTarget.open)}>
          <summary>Previous decisions and drafts</summary>
          {showPast &&
            earlier.map(d => {
              const a = d.advice
              if (a.kind === 'clarify') return null
              const doc = p.documents.find(item => item.decisionId === d.id)!
              const report = d.experimentId && active.find(e => e.experimentId === d.experimentId)
              const prior = comparison(p, d.through).prior
              return (
                <details key={d.id} className={styles.fold}>
                  <summary>{a.move}</summary>
                  <div className={styles.flow}>
                    <p className={styles.small}>
                      {d.at.slice(0, 10)} · {report ? report.kind : 'Superseded'}
                    </p>
                    <p>{a.rationale}</p>
                    {prior && a.kind === 'revise' && <p>{a.changed}</p>}
                    {a.test && (
                      <>
                        <blockquote>
                          <b>Prediction</b> {a.test.prediction}
                        </blockquote>
                        <ol className={styles.steps}>
                          {a.test.steps.map((step, i) => (
                            <li key={i}>{step}</li>
                          ))}
                        </ol>
                        <p>
                          <b>Measure</b> {a.test.measure}
                        </p>
                      </>
                    )}
                    {report && (
                      <blockquote>
                        <b>{report.kind === 'abandoned' ? 'Abandoned' : 'Reported'}</b>{' '}
                        {reportText(report)}
                      </blockquote>
                    )}
                    <Draft doc={doc} project={p} />
                    <Explain decision={d} project={p} />
                  </div>
                </details>
              )
            })}
        </details>
      )}
    </div>
  )
}
