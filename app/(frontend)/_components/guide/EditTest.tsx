import { useState } from 'react'
import { amend } from '@/lib/guide/amend'
import { testSchema } from '@/lib/guide/contracts'
import { latestPlan, type Project } from '@/lib/guide/project'
import { useGuide } from './Session'
import styles from './workspace.module.css'
import editorial from '../../editorial.module.css'

export default function EditTest({ project }: { project: Project }) {
  const { book } = useGuide()
  const [error, setError] = useState('')
  const plan = latestPlan(project)!.advice
  const test = plan.test!
  return (
    <details className={styles.fold}>
      <summary>Edit this test yourself</summary>
      <form
        className={styles.flow}
        method="post"
        onSubmit={event => {
          event.preventDefault()
          const values = new FormData(event.currentTarget)
          const field = (key: string) => String(values.get(key)).trim()
          const updated = {
            prediction: field('prediction'),
            who: field('who'),
            timebox: field('timebox'),
            steps: field('steps')
              .split('\n')
              .map(s => s.trim())
              .filter(Boolean),
            measure: field('measure'),
            proceed: field('proceed'),
            change: field('change'),
            stop: field('stop'),
            inconclusive: field('inconclusive'),
          }
          if (
            !testSchema.safeParse(updated).success ||
            !field('move') ||
            !field('assumption') ||
            !field('reason')
          ) {
            return setError(
              'Fill in every field. Use one to five steps, up to 300 characters each.',
            )
          }
          book.change(amend(project, field('move'), field('assumption'), updated, field('reason')))
        }}
      >
        <p className={styles.small}>
          Set your own terms. This keeps the previous version and copies your edited draft. These
          edits stay on your device until you request live advice.
        </p>
        <label>
          Move
          <textarea name="move" defaultValue={plan.move} rows={2} required maxLength={180} />
        </label>
        <label>
          Assumption
          <textarea
            name="assumption"
            defaultValue={plan.frame.assumption}
            rows={2}
            required
            maxLength={240}
          />
        </label>
        {(
          [
            ['prediction', 'Prediction'],
            ['who', 'Who to involve'],
            ['timebox', 'Timebox'],
            ['steps', 'Steps, one per line'],
            ['measure', 'What to measure'],
            ['proceed', 'Continue if'],
            ['change', 'Change course if'],
            ['stop', 'Stop if'],
            ['inconclusive', 'Inconclusive if'],
          ] as const
        ).map(([key, label]) => (
          <label key={key}>
            {label}
            <textarea
              name={key}
              required
              rows={key === 'steps' ? 6 : 2}
              maxLength={key === 'steps' ? 1504 : testSchema.shape[key].maxLength!}
              defaultValue={key === 'steps' ? test.steps.join('\n') : test[key]}
            />
          </label>
        ))}
        <label>
          Why change the test?
          <textarea
            name="reason"
            required
            maxLength={360}
            rows={2}
            placeholder="What changed, and why it matters."
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <button className={editorial.button}>Use my version</button>
      </form>
    </details>
  )
}
