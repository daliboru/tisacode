import Link from 'next/link'
import { Arrow } from '../Editorial'
import styles from '../../editorial.module.css'

const hungarianUrl = 'https://www.pricajmadjarski.com/'

const platforms = [
  {
    name: 'Pričaj Mađarski',
    detail: 'Hungarian for a citizenship interview',
    href: hungarianUrl,
  },
  {
    name: 'Govori slovensko',
    detail: 'Slovenian for a first shift at work',
    href: 'https://govorislovensko.si',
  },
  {
    name: 'English Please',
    detail: 'British English for a job interview',
    href: 'https://englishplease.app',
  },
]

function SectionHeading({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <>
      <span className={styles.mono}>{label}</span>
      <h2>{children}</h2>
    </>
  )
}

export default function SpeakXCaseStudy() {
  return (
    <article id="speak-x" className={styles.study} aria-label="Speak-X case study">
      <section id="overview">
        <SectionHeading label="01 / The business question">
          What has to change in a new market?
        </SectionHeading>
        <p>
          Translate a Hungarian citizenship interview into Slovenian and you’ve got a fairly niche
          product.
        </p>
        <p>
          To decide what to rebuild, we started with the conversation each learner needed to have.
          Here’s one example from each platform.
        </p>
        <ul className="space-y-3">
          {platforms.map(platform => (
            <li key={platform.href}>
              <a
                href={platform.href}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold underline underline-offset-4"
              >
                {platform.name}
              </a>
              <span className="block">{platform.detail}</span>
            </li>
          ))}
        </ul>
      </section>

      <section id="problem">
        <SectionHeading label="02 / Product discovery">The interview is on Tuesday.</SectionHeading>
        <p>A clerk at the consulate asks where you were born. In Hungarian.</p>
        <p>You know the answer. You even know the words.</p>
        <p>Silence.</p>
        <p>
          A textbook can leave conversation until the last chapter. Someone with an interview this
          week needs to practise answering out loud today. So that’s the first lesson.
        </p>
      </section>

      <section id="solution">
        <SectionHeading label="03 / Engineering">
          The tutor can improvise. Billing can’t.
        </SectionHeading>
        <p>
          The AI tutor responds to what the learner says and reads corrections aloud. We kept the
          language it teaches separate from the one it uses to explain a mistake. A new language
          pack lets us offer the same course to a different audience.
        </p>
        <p>
          The lesson engine keeps track of what they got wrong and when to practise it again.
          Someone who starts on the web and comes back on Telegram has the same word list, progress
          and subscription.
        </p>
        <p>
          We built that engine once. Each platform has its own lessons, voice, website, Telegram bot
          and prices. We can change the review schedule for all three in one place or test a new
          subscription price on English Please alone.
        </p>
      </section>

      <section id="results">
        <SectionHeading label="04 / Usage">Pričaj Mađarski.</SectionHeading>
        <dl className={styles.figures}>
          <div>
            <dt>Telegram users</dt>
            <dd>500+</dd>
          </div>
          <div>
            <dt>Lessons completed</dt>
            <dd>2,000+</dd>
          </div>
        </dl>
        <p className={styles.source}>
          Figures reported by{' '}
          <a
            href={hungarianUrl}
            className="underline underline-offset-4"
            target="_blank"
            rel="noopener noreferrer"
          >
            Pričaj Mađarski
          </a>
          , our Hungarian platform. Checked 21 December 2026.
        </p>
      </section>

      <section id="visit">
        <SectionHeading label="05 / Running the business">
          What if they practise every day?
        </SectionHeading>
        <p>
          We pay to bring learners in. Then we watch who comes back, who takes out a subscription
          and what it costs to keep teaching them.
        </p>
        <p>
          Every voice message costs money to process. A learner who practises every day is exactly
          the customer we want. We’d better remember that when we set the price.
        </p>
        <div className={styles.actions}>
          <a
            href="https://speak-x.com/"
            target="_blank"
            rel="noopener noreferrer"
            className={styles.button}
          >
            Open Speak-X <Arrow />
          </a>
          <Link href="/#contact" className={styles.link}>
            Talk to us <Arrow />
          </Link>
        </div>
      </section>
    </article>
  )
}
