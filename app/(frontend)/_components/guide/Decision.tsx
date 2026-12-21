import { useRef, useState } from 'react'
import {
  brief,
  comparison,
  type Decision as DecisionRecord,
  type Project,
} from '@/lib/guide/project'
import { isSerbian } from '@/lib/guide/turn'
import { reportText } from '@/lib/guide/observations'
import { ObservationFields, readMeasures } from './ObservationFields'
import type { Experiment } from '@/lib/guide/contracts'
import { sampleAccess, sampleResults } from '@/lib/guide/worksheet'
import { Arrow, Label } from '../Editorial'
import { ModelNotice, useGuide } from './Session'
import { Draft, Handover } from './Handover'
import { Explain } from './History'
import Estimates from './Estimates'
import EditTest from './EditTest'
import editorial from '../../editorial.module.css'
import styles from './workspace.module.css'

type Screen = 'read' | 'result' | 'change'

function Reply({
  p,
  d,
  screen,
  close,
}: {
  p: Project
  d: DecisionRecord
  screen: Screen
  close: () => void
}) {
  const { book, provider } = useGuide()
  const [answer, setAnswer] = useState('')
  const [abandon, setAbandon] = useState(false)
  const [live, setLive] = useState(false)
  const field = useRef<HTMLTextAreaElement>(null)
  const question = screen === 'read'
  const result = screen === 'result'
  const sample = p.mode === 'sample'
  const a = d.advice
  const kind = question ? 'answer' : result ? 'result' : abandon ? 'abandoned' : 'constraint'
  const options =
    question && p.decisions.length === 1
      ? [sampleAccess]
      : result && p.documents.length === 1
        ? sampleResults
        : []

  return (
    <form
      className={styles.flow}
      method="post"
      onSubmit={e => {
        e.preventDefault()
        const measures = result ? readMeasures(e.currentTarget) : undefined
        if (answer.trim())
          void book.run({ kind, text: answer, measures }, live ? 'live' : undefined)
      }}
    >
      {!question && (
        <>
          <Label>{result ? 'Your result' : 'Change direction'}</Label>
          <h1>{result ? 'What happened?' : 'What should change?'}</h1>
          {a.kind !== 'clarify' && a.test && (
            <blockquote>
              <b>Proposed prediction</b> {a.test.prediction}
            </blockquote>
          )}
        </>
      )}
      <label>
        {question
          ? 'Your answer'
          : result
            ? 'What did you see?'
            : 'Add a constraint or correct an assumption'}
        <textarea
          ref={field}
          rows={result ? 5 : 3}
          value={answer}
          required
          maxLength={2400}
          placeholder={
            result
              ? 'Include counts, dates or amounts if you have them.'
              : question
                ? 'A sentence is plenty.'
                : 'For example, we only have one afternoon.'
          }
          onChange={e => setAnswer(e.target.value)}
        />
      </label>
      {result && <ObservationFields />}
      {sample && options.length > 0 && (
        <div className={styles.prompts}>
          <span className={editorial.mono}>
            Sample {question ? 'answer' : 'results'} · Select to edit
          </span>
          {options.map(text => (
            <button
              key={text}
              type="button"
              onClick={() => {
                setAnswer(text)
                field.current?.focus()
              }}
            >
              {text} <Arrow />
            </button>
          ))}
        </div>
      )}
      {screen === 'change' && a.kind !== 'clarify' && a.test && (
        <label className={styles.check}>
          <input type="checkbox" checked={abandon} onChange={e => setAbandon(e.target.checked)} />I
          abandoned this test before finishing it.
        </label>
      )}
      {p.mode === 'worksheet' && provider && (
        <label className={styles.check}>
          <input type="checkbox" checked={live} onChange={e => setLive(e.target.checked)} />
          Switch this project to live advice
        </label>
      )}
      {(p.mode === 'live' || live) && (
        <p className={styles.small}>
          <ModelNotice />
        </p>
      )}
      <div className={styles.actions}>
        <button type="submit" className={editorial.button} disabled={!answer.trim()}>
          {question ? 'Continue' : result ? 'Review my result' : 'Revise my plan'}{' '}
          <Arrow direction="right" />
        </button>
        {question ? (
          <>
            <button
              type="button"
              className={styles.textButton}
              onClick={() =>
                book.run({ kind: 'unknown', text: 'I don’t know' }, live ? 'live' : undefined)
              }
            >
              I don’t know
            </button>
            <button
              type="button"
              className={styles.textButton}
              onClick={() =>
                book.run(
                  { kind: 'skip', text: 'Give me your best take now' },
                  live ? 'live' : undefined,
                )
              }
            >
              Give me your best take now
            </button>
          </>
        ) : (
          <button type="button" className={styles.textButton} onClick={close}>
            Cancel
          </button>
        )}
      </div>
    </form>
  )
}

export function Test({ test: t }: { test: Experiment }) {
  return (
    <div className={styles.experiment}>
      <div className={editorial.mono}>Proposed test</div>
      <h2>{t.prediction}</h2>
      <p className={styles.small}>
        {t.who} {t.timebox}
      </p>
      <ol className={styles.steps}>
        {t.steps.map((step, i) => (
          <li key={i}>{step}</li>
        ))}
      </ol>
      <p>
        <b>Measure</b> {t.measure}
      </p>
      <details className={styles.fold}>
        <summary>Proposed decision criteria</summary>
        <dl>
          <dt>Continue</dt>
          <dd>{t.proceed}</dd>
          <dt>Change</dt>
          <dd>{t.change}</dd>
          <dt>Stop</dt>
          <dd>{t.stop}</dd>
          <dt>Inconclusive</dt>
          <dd>{t.inconclusive}</dd>
        </dl>
      </details>
    </div>
  )
}

export default function Decision({
  project: p,
  decision: d,
}: {
  project: Project
  decision: DecisionRecord
}) {
  const [screen, setScreen] = useState<Screen>('read')
  const a = d.advice
  const lang = isSerbian(brief(p).text) ? 'sr-Latn' : undefined
  const { prior, observed, changes } = comparison(p)
  const response = changes.at(-1)
  const source = p.evidence.find(e => e.id === a.evidenceIds.at(-1))
  const reply = <Reply p={p} d={d} screen={screen} close={() => switchTo('read')} />
  function switchTo(next: Screen) {
    setScreen(next)
    requestAnimationFrame(() => {
      const selector = next === 'read' ? 'h1' : 'textarea'
      const target = document.querySelector<HTMLElement>('#workspace ' + selector)
      if (target) {
        if (selector === 'h1') target.tabIndex = -1
        target.focus({ preventScroll: true })
      }
      window.scrollTo(0, 0)
    })
  }

  if (screen !== 'read') return <div className={styles.flow}>{reply}</div>
  return (
    <article className={styles.flow}>
      {a.kind === 'clarify' ? (
        <>
          <Label>{prior ? 'Check the evidence' : 'One question'}</Label>
          <h1 lang={lang}>{a.question}</h1>
          <p lang={lang} className={styles.lead}>
            {a.frame.insight}
          </p>
          {reply}
          <dl className={styles.reflection}>
            <dt>You said</dt>
            <dd>{source && reportText(source)}</dd>
            <dt>Working assumption</dt>
            <dd>{a.frame.assumption}</dd>
            <dt>Still unknown</dt>
            <dd>{a.frame.unknown}</dd>
          </dl>
        </>
      ) : (
        <>
          <Label>
            {d.model === 'user'
              ? 'Your revised test'
              : a.kind === 'revise'
                ? `Revised decision · ${a.verdict}`
                : 'Recommended first step'}
          </Label>
          <h1 lang={lang}>{a.move}</h1>
          {a.kind === 'revise' && (
            <>
              <div className={styles.comparison}>
                <div>
                  <span className={editorial.mono}>
                    {prior?.advice.test ? 'We expected' : 'Previous move'}
                  </span>
                  <p>{prior?.advice.test?.prediction ?? prior?.advice.move}</p>
                </div>
                <div>
                  <span className={editorial.mono}>
                    {d.model === 'user'
                      ? 'New prediction'
                      : observed
                        ? 'You reported'
                        : 'You changed'}
                  </span>
                  <p>
                    {d.model === 'user'
                      ? a.test?.prediction
                      : observed
                        ? reportText(observed)
                        : response?.text}
                  </p>
                  {observed && response?.kind === 'answer' && (
                    <p>
                      <b>Clarification</b> {response.text}
                    </p>
                  )}
                </div>
              </div>
              <p lang={lang} className={styles.lead}>
                {a.changed}
              </p>
              <p>
                <b>Still open</b> {a.stillOpen}
              </p>
            </>
          )}
          {a.kind === 'recommend' && (
            <p lang={lang} className={styles.lead}>
              {a.rationale}
            </p>
          )}
          <div className={styles.actions}>
            {a.test && (
              <button className={editorial.button} onClick={() => switchTo('result')}>
                I tried it <Arrow direction="right" />
              </button>
            )}
            <button className={styles.textButton} onClick={() => switchTo('change')}>
              {a.test ? 'Revise the plan' : 'Reopen with evidence'}
            </button>
          </div>
          <Estimates project={p} risk={a.frame.risk} />
          {a.test && <Test test={a.test} />}
          {a.test && <EditTest project={p} />}
          <Draft doc={p.documents.find(doc => doc.decisionId === d.id)!} project={p} />
        </>
      )}
      <Explain decision={d} project={p} />
      {a.kind !== 'clarify' && <Handover project={p} plan={a} />}
    </article>
  )
}
