import Image from 'next/image'
import Link from 'next/link'
import Menu from '@/components/Menu'
import poll from '@/public/images/summit-poll.svg'
import { Arrow, Label } from '../../_components/Editorial'
import Footer from '../../_components/landing/Footer'
import { pageMetadata } from '../../metadata'
import styles from '../../editorial.module.css'
import layout from './summit.module.css'

export const metadata = pageMetadata({
  path: '/work/summit-platform',
  title: 'Summit platform · The summit dates weren’t going to move. | Tisacode',
  description:
    'How Dalibor Belić worked alongside Abstract - Extraordinary on live transcripts, AI chat and polling for four international investment summits.',
  image: '/images/og-summit-platform.png',
  alt: 'A live poll travels from the organiser’s console to a phone, the stage screen and a PDF.',
})

function Poll({ className }: { className: string }) {
  return (
    <figure className={`${layout.poll} ${className}`}>
      <figcaption>
        One poll. <br />
        Four views.
      </figcaption>
      <Image
        src={poll}
        alt="The organiser opens a poll in the console. Attendees vote on their phones. The results appear on the stage screen and the organiser exports them as a PDF."
        unoptimized
      />
    </figure>
  )
}

export default function SummitPlatformPage() {
  return (
    <div className={styles.spread} id="top">
      <Menu />
      <Poll className={`${styles.cover} ${layout.cover}`} />
      <main id="main" className={styles.copy}>
        <div className={styles.intro}>
          <Label>01 / Client work · Summit platform</Label>
          <h1>The summit dates weren’t going to move.</h1>
        </div>
        <article className={styles.study} aria-label="Summit platform case study">
          <section>
            <h2>Four fixed dates.</h2>
            <p>
              Moving a release date takes a few clicks. Moving an international investment
              summit is a little more involved. There were four of them, in Riyadh, Tokyo,
              Miami and Rome.
            </p>
            <p>
              Our founder, Dalibor Belić, worked alongside Abstract - Extraordinary as technical
              product owner and lead mobile developer. He translated the organisers’ requirements
              into releases, led up to three frontend engineers and supported all four events live.
            </p>
          </section>

          <section>
            <h2>What did the speaker just say?</h2>
            <p>
              You’ve heard the answer. What was the question? Attendees could scroll back
              through the live transcript on their phones. If they’d missed half the discussion,
              they could ask the app to catch them up.
            </p>
            <p>
              The team already had a way to find relevant passages in transcripts, session
              material and the institute’s own content. Dalibor designed and built the AI chat on
              top of that system. It used those passages to answer attendees’ questions while
              the session was still under way.
            </p>
          </section>

          <section>
            <h2>A show of hands is hard to export.</h2>
            <p>
              An organiser opened a poll from the console. The question appeared on attendees’
              phones. They voted, and the results went up on the stage screen.
            </p>
            <Poll className={layout.inline} />
            <p>
              Anyone in the room could see how the vote went. For anyone who needed the results
              afterwards, the organiser could export the same poll as a PDF.
            </p>
          </section>

          <section>
            <h2>What changed for the next event?</h2>
            <p>
              Take meeting bookings. Two people can agree on a time and still have nowhere to
              meet. The booking system had to match available slots to rooms, account for time
              zones and show the right price.
            </p>
            <p>
              The team turned the early prototypes into one platform. Organisers could use it
              to run multiple events, each under its own brand.
            </p>
            <div className={styles.actions}>
              <Link className={styles.button} href="/#contact">
                Talk to us <Arrow />
              </Link>
              <Link className={styles.link} href="/our-products">
                Next project · Speak-X <Arrow direction="right" />
              </Link>
            </div>
          </section>
        </article>
        <Footer />
      </main>
    </div>
  )
}
