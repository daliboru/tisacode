import { Label } from '../Editorial'
import styles from '../../editorial.module.css'

const services = [
  {
    audience: 'For founders',
    title: 'Build something worth paying for.',
    body: 'Product discovery gets interesting when you put a price next to the prototype. We do that while it’s still cheap to change your mind.',
    offers: [
      [
        'Test the idea.',
        'We ask potential customers to show us how they solve the problem today. What does it cost them? Who would sign off on a replacement?',
      ],
      [
        'Build the MVP.',
        'We test the trickiest bit of engineering first. Then we design and build the smallest version a customer can buy and use, from sign-up to receipt.',
      ],
      [
        'Find out what brings people back.',
        'We look at what customers do after they sign up. If they disappear halfway through setup, we change one thing and check whether more of them finish and come back next week.',
      ],
    ],
  },
  {
    audience: 'For established businesses',
    title: 'Rewire it with the lights on.',
    body: 'Your software pays the bills. It also takes three people and a spreadsheet to change a price. We sit down with all three before we touch the spreadsheet.',
    offers: [
      [
        'Find the bottleneck.',
        'We follow a real transaction from order to payment. Our systems audit shows where time and money go, what to fix first and what to leave alone.',
      ],
      [
        'Modernise in stages.',
        'We put tests around the behaviour your customers rely on, replace one piece at a time and keep a way back if a release goes wrong.',
      ],
      [
        'Check the maths on AI.',
        'Take a week’s worth of old support tickets. How many can a model send to the right person? How much time does that save once someone’s fixed the mistakes?',
      ],
      [
        'Help your team take over.',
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
      <p className={styles.lead}>
        We run{' '}
        <a href="#speak-x" className="underline underline-offset-4">
          Speak-X
        </a>
        , our own language learning business. We pay for the ads, test subscription prices and see
        who comes back for lesson two. The ad bill arrives either way.
      </p>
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
