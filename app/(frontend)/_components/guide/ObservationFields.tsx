import { measuresSchema, type Measures } from '@/lib/guide/contracts'
import styles from './workspace.module.css'

export function readMeasures(form: HTMLFormElement): Measures | undefined {
  const values = new FormData(form)
  const entered = (key: string) => String(values.get(key) ?? '').trim() || undefined
  const m = {
    date: entered('observedOn'),
    amount: entered('amount'),
    reached: entered('reached') === undefined ? undefined : Number(entered('reached')),
    paid: entered('paid') === undefined ? undefined : Number(entered('paid')),
  }
  return Object.values(m).every(value => value === undefined) ? undefined : measuresSchema.parse(m)
}

export function ObservationFields({ initial }: { initial?: Measures }) {
  return (
    <details className={styles.fold} open={initial ? true : undefined}>
      <summary>Add counts, a date or an amount</summary>
      <p className={styles.small}>
        Optional. Count the same group for this attempt. Leave unknowns blank.
      </p>
      <div className={styles.inputs}>
        <label>
          Date of result
          <input type="date" name="observedOn" defaultValue={initial?.date} max="9999-12-31" />
        </label>
        <label>
          Amount with currency
          <input type="text" name="amount" maxLength={60} defaultValue={initial?.amount} />
        </label>
        <label>
          People reached
          <input
            type="number"
            name="reached"
            defaultValue={initial?.reached}
            min="0"
            max="1000000000"
          />
        </label>
        <label>
          People who paid
          <input type="number" name="paid" defaultValue={initial?.paid} min="0" max="1000000000" />
        </label>
      </div>
    </details>
  )
}
