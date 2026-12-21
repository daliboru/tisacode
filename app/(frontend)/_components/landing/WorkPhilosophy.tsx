import { Label } from '../Editorial'
import styles from '../../editorial.module.css'

const principles = [
  {
    part: 'Business objectives',
    title: 'We ask why.',
    text: 'A ticket tells us what to build. We sit down with the people who wrote it and agree on what should change for the business. Half the time the real problem sits one room over.',
  },
  {
    part: 'Product strategy',
    title: 'Change is the only spec.',
    text: 'We pick the smallest release that can settle a real question. Will someone pay? Will the team use it? The answer decides what we build next.',
  },
  {
    part: 'Processes',
    title: 'Follow the paperwork.',
    text: 'We follow an order from the first click to the invoice. Somewhere along the way, somebody is copying a number from one screen to another. Usually for a very good reason.',
  },
  {
    part: 'Technology',
    title: 'No bare wires.',
    text: 'We draw clear boundaries between the parts that change at different speeds. Replacing a payment provider shouldn’t mean rewriting the checkout.',
  },
  {
    part: 'Data & automation',
    title: 'Retire the copy and paste.',
    text: 'We give each number one source, automate the routine work and make exceptions visible. A failed import should tell someone it failed. Ideally before payroll.',
  },
  {
    part: 'People & operations',
    title: 'Someone has to live here.',
    text: 'Our job is to make ourselves unnecessary. We pair with your team, document the decisions and stay through launch. At 2 a.m. you’ll want labels on the fuse box.',
  },
]

export default function WorkPhilosophy() {
  return (
    <section className={styles.chapter} id="approach">
      <Label>How we work</Label>
      <h2>House rules.</h2>
      <p className={styles.lead}>
        Workshops first, code later. You see working software every two weeks and we check it
        against the problem we set out to solve.
      </p>
      <ol className={styles.rules}>
        {principles.map(({ part, title, text }, index) => (
          <li key={part} data-step>
            <span className={styles.mono}>
              0{index + 1} / {part}
            </span>
            <h3>{title}</h3>
            <p>{text}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}
