import { useState } from 'react'
import { reportText } from '@/lib/guide/observations'
import { brief, comparison, facts, latestPlan, type Project } from '@/lib/guide/project'
import styles from './map.module.css'

type Node = { label: string; text: string; detail: string; active: boolean; changed?: boolean }

function nodesFor(p?: Project): Node[] {
  const d = p?.decisions.at(-1)
  const a = d?.advice
  const plan = p && latestPlan(p)?.advice
  const last = p && facts(p).findLast(e => e.kind === 'result' || e.kind === 'abandoned')
  const source =
    p &&
    d &&
    facts(p)
      .filter(e => a?.evidenceIds.includes(e.id))
      .map(reportText)
      .join('\n')
  const original = last && p?.decisions.find(d => d.experimentId === last.experimentId)?.advice
  const revised = a?.kind === 'revise'
  const goal = p && brief(p).text
  const result = {
    label: last?.kind === 'abandoned' ? 'Set aside' : 'Observed',
    text: last ? reportText(last) : 'Bring back what happened.',
    detail:
      original && original.kind !== 'clarify'
        ? `Earlier prediction — ${original.test?.prediction}\n${last?.origin === 'sample' ? 'Sample' : 'Your report'} — ${last?.text}`
        : 'Record what actually happened. A result can change the question.',
    active: !!last,
  }

  const risk = {
    label: revised ? 'Current assumption' : 'Assumption',
    text: a?.frame.assumption || 'What could make the idea fall through?',
    detail: a
      ? `Working assumption. ${a.frame.unknown}\n\nBased on your entry\n${source}`
      : 'Identify one thing that would change the decision if it turned out to be wrong.',
    active: !!a,
    changed: revised,
  }
  const test = {
    label: plan && !plan.test ? 'Decision' : revised ? 'Next test' : 'Test',
    text: plan?.move || 'Choose one thing to try.',
    detail: plan
      ? `${plan.test?.prediction ?? plan.reverseIf}\n${plan.rationale}`
      : 'Agree on what you would expect to see before you try it.',
    active: !!plan,
    changed: revised,
  }
  const goalNode = {
    label: 'Goal',
    text: a?.frame.goal || goal || 'What would you like to change?',
    detail: goal
      ? 'Your brief\n' + goal
      : 'Start with a rough idea, an existing product or a slow process.',
    active: !!p,
  }
  return last && (revised || a?.kind === 'clarify')
    ? [goalNode, result, risk, test]
    : [goalNode, risk, test, result]
}

export default function DecisionMap({ project }: { project?: Project }) {
  const [open, setOpen] = useState<string>()
  const a = project?.decisions.at(-1)?.advice
  const count = project?.decisions.filter(d => d.advice.kind !== 'clarify').length || 1
  const old = project && comparison(project).prior
  return (
    <aside className={styles.map} id="decision-map" aria-labelledby="map-title" tabIndex={-1}>
      <div className={styles.inner}>
        <div className={styles.caption}>
          <span>Fig. {String(count).padStart(2, '0')}</span>
          <i /> Decision map
        </div>
        <h2 id="map-title">{a?.kind === 'revise' ? 'What changed.' : 'What has to hold.'}</h2>
        <ol>
          {nodesFor(project).map(({ label, text, detail, active, changed }, index) => (
            <li key={label} data-active={active} data-changed={changed}>
              <button
                type="button"
                aria-expanded={open === label}
                aria-controls={`support-${index}`}
                onClick={() => setOpen(open === label ? undefined : label)}
              >
                <span className={styles.terminal} />
                <span>
                  <span className={styles.label}>{label}</span>
                  <span className={styles.value}>{text}</span>
                </span>
                <span aria-hidden="true" className={styles.plus} />
              </button>
              <div id={`support-${index}`} hidden={open !== label} className={styles.detail}>
                {detail}
              </div>
            </li>
          ))}
        </ol>
        {a?.kind === 'revise' && old ? (
          <div className={styles.change}>
            <span className={styles.label}>
              {old.advice.frame.risk === a.frame.risk
                ? 'Why the test changed'
                : `Changed connection · ${old.advice.frame.risk} → ${a.frame.risk}`}
            </span>
            <p>{a.changed}</p>
            <details>
              <summary>See the previous connection</summary>
              <p>{old.advice.frame.assumption}</p>
              <p>→ {old.advice.move}</p>
            </details>
          </div>
        ) : (
          <div className={styles.hint}>Select a point to see what supports it.</div>
        )}
        <button
          className={styles.back}
          onClick={() => {
            document.getElementById('workspace')?.focus()
            window.scrollTo(0, 0)
          }}
        >
          Back to the guide ↑
        </button>
      </div>
    </aside>
  )
}
