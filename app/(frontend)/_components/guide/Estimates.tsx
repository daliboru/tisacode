import { useState } from 'react'
import type { Risk } from '@/lib/guide/contracts'
import { facts, type Project } from '@/lib/guide/project'
import {
  contribution,
  estimateText,
  proposedWorkload,
  formatNumber,
  savings,
  type Workload,
} from '@/lib/guide/estimates'
import styles from './workspace.module.css'

const fields: [keyof Workload, string][] = [
  ['casesPerWeek', 'Cases per week'],
  ['currentMinutes', 'Current minutes per case'],
  ['proposedMinutes', 'Proposed minutes per case'],
  ['extraMinutes', 'Extra check minutes per case'],
  ['exceptionPercent', 'Exceptions (%)'],
  ['exceptionMinutes', 'Extra minutes per exception'],
]

function Pilot({ input }: { input: Workload }) {
  const [w, set] = useState(input)
  const h = savings(w)
  return (
    <div className={styles.calculation}>
      <p>{estimateText(w)}</p>
      <details className={styles.fold}>
        <summary>Allow for checks and exceptions</summary>
        <p>
          Try different estimates below. These figures are temporary. Record actual times as a
          result.
        </p>
        <div className={styles.inputs}>
          {fields.map(([key, label]) => (
            <label key={key}>
              {label}
              <input
                type="number"
                min={0}
                max={key === 'exceptionPercent' ? 100 : 1000000}
                value={w[key] || ''}
                placeholder="0"
                step={key === 'casesPerWeek' ? 1 : 'any'}
                onChange={e => {
                  if (e.target.validity.valid) set({ ...w, [key]: Number(e.target.value) })
                }}
              />
            </label>
          ))}
        </div>
        <output>
          Allow {formatNumber(h.reviewHours)} hours/week for extra checks and exceptions. Estimated
          net saving of {formatNumber(h.netHours)} hours/week.
        </output>
      </details>
    </div>
  )
}

function Margin() {
  const [values, setValues] = useState(['', '', ''])
  const [price, costs, labour] = values.map(n => Math.round(Number(n) * 100))
  const ready = values.every(Boolean)
  return (
    <details className={styles.fold}>
      <summary>Estimate contribution per sale</summary>
      <p>
        Use one currency throughout. Include fees, acquisition and any rework. Estimates here are
        temporary.
      </p>
      <div className={styles.inputs}>
        {['Price per sale', 'Variable costs per sale', 'Labour per sale'].map((label, i) => (
          <label key={label}>
            {label}
            <input
              type="number"
              min="0"
              max="1000000"
              step="0.01"
              value={values[i]}
              onChange={e => {
                if (e.target.validity.valid)
                  setValues(values.map((v, j) => (i === j ? e.target.value : v)))
              }}
            />
          </label>
        ))}
      </div>
      <output>
        {ready &&
          `Estimated contribution before fixed costs = ${values[0]} − ${values[1]} − ${values[2]} = ${(contribution(price, [costs, labour], 1).perCompletion / 100).toFixed(2)} per sale.`}
      </output>
    </details>
  )
}

export default function Estimates({ project, risk }: { project: Project; risk: Risk }) {
  const w = proposedWorkload(facts(project))
  if (w) return <Pilot input={w} />
  return risk === 'economics' ? <Margin /> : null
}
