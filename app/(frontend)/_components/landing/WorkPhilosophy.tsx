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
    text: 'You built an app for freelancers. A whole agency is sharing one login. Before we send a stern email, we ask what they’d want from a team plan.',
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
    title: 'Once is enough.',
    text: 'If you’ve logged your hours, nobody should have to type them in again. A failed import should tell someone it failed. Ideally before payroll.',
  },
  {
    part: 'People & operations',
    title: 'Someone has to live here.',
    text: 'Our job is to make ourselves unnecessary. We pair with your team, document the decisions and stay through launch. At 2 a.m. you’ll want labels on the fuse box.',
  },
]

export default function WorkPhilosophy() {
  return (
    <section className={styles.chapter} id="approach" data-pose={1.5}>
      <Label>How we work</Label>
      <h2>House rules.</h2>
      <p className={styles.lead}>
        Workshops first, code later. You see working software every two weeks and we check it
        against the problem we set out to solve.
      </p>
      <ol className={styles.rules}>
        {principles.map(({ part, title, text }, index) => (
          <li key={part} data-pose={index + 2}>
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
