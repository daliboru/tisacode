import { Label } from '../Editorial'
import styles from '../../editorial.module.css'

const services = [
  {
    audience: 'For founders',
    title: 'Build the first version.',
    body: 'We start with the one thing a customer would pay for. We test the riskiest assumption together, then build an MVP around that first sale.',
    offers: [
      [
        'Product & technical validation',
        'We put a prototype in front of potential customers and test the trickiest part of the technology before you commit to the full build.',
      ],
      [
        'MVP & product engineering',
        'We design the first journey from sign-up to the moment someone gets value. Then we build it, ship it and sit down with you to see where people get stuck.',
      ],
    ],
  },
  {
    audience: 'For established businesses',
    title: 'Keep the lights on.',
    body: 'Your software pays the bills. It also takes three people and a spreadsheet to change a price. We untangle the parts that slow you down while the business keeps running.',
    offers: [
      [
        'Product & systems audit',
        'We follow a real transaction through the software and the people around it. You get a map of the bottlenecks and a short list of changes in the order we’d make them.',
      ],
      [
        'Legacy modernisation',
        'We put tests around the behaviour your customers rely on, replace one piece at a time and keep a way back if a release goes wrong.',
      ],
      [
        'Team enablement',
        'We work alongside your engineers on live releases, set up automated tests and deployments, and leave the next release in their hands.',
      ],
    ],
  },
]

export default function Services() {
  return (
    <section id="services" className={styles.chapter} data-step>
      <Label>Services</Label>
      <h2>What we do.</h2>
      {services.map(({ title, audience, body, offers }) => (
        <div key={audience} className={styles.audience}>
          <span className={styles.mono}>{audience}</span>
          <h3>{title}</h3>
          <p>{body}</p>
          <div className={styles.offers}>
            {offers.map(([name, detail]) => (
              <details key={name}>
                <summary>{name}</summary>
                <p>{detail}</p>
              </details>
            ))}
          </div>
        </div>
      ))}
    </section>
  )
}
