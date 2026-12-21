import Image from 'next/image'
import Link from 'next/link'
import ContactForm from '@/components/ContactForm'
import Menu from '@/components/Menu'
import hallway from '@/public/images/background.jpg'
import Footer from './_components/landing/Footer'
import SpeakXExample from './_components/landing/SpeakXExample'
import Services from './_components/landing/Services'
import WorkPhilosophy from './_components/landing/WorkPhilosophy'
import Assembly from './_components/landing/assembly/Assembly'
import { Arrow, Label } from './_components/Editorial'
import { pageMetadata } from './metadata'
import styles from './editorial.module.css'

export const metadata = pageMetadata({
  path: '/',
  title: 'Tisacode · Wired to be rewired.',
  description:
    'We help established businesses change the software they rely on. Explore our founder’s work on a live summit platform and the AI language tutor we run ourselves.',
  image: '/images/og-rewired.png',
  alt: 'Tisacode’s orange and chrome invention machine beside the words “Wired to be rewired.”',
})

export default function HomePage() {
  return (
    <div className={styles.spread} id="top">
      <Menu />
      <Assembly />
      <main className={styles.copy} id="main">
        <section className={styles.intro}>
          <Label>Product &amp; technology consultancy</Label>
          <h1>
            You flip the hallway switch and the{' '}
            <span className={styles.underline}>
              bathroom
              <svg viewBox="0 0 225 15" preserveAspectRatio="none" aria-hidden="true">
                <path d="M3 12C55 4 151 1 221 6" />
              </svg>
            </span>{' '}
            light comes on.
          </h1>
          <p>Nobody remembers who wired it. Nobody wants to touch it.</p>
          <p>
            We help established businesses change the software they rely on. We also help founders
            launch new products. We build and run a few of our own.
          </p>
          <div className={styles.actions}>
            <Link className={styles.button} href="#contact">
              Let’s talk <Arrow />
            </Link>
            <Link className={styles.link} href="#work">
              See our work <Arrow direction="down" />
            </Link>
          </div>
          <Image
            className={styles.hallway}
            src={hallway}
            alt="A silhouette passing behind a row of lit hallway windows"
            sizes="(max-width: 799px) 90vw, 43vw"
            placeholder="blur"
            priority
          />
        </section>

        <section id="work" className={`${styles.chapter} ${styles.summit}`} data-pose={1 / 3}>
          <Label>01 / Client work</Label>
          <h2>The summit dates weren’t going to move.</h2>
          <p className={styles.cities}>Riyadh. Tokyo. Miami. Rome.</p>
          <p className={styles.lead}>
            You walk into a panel halfway through. You open the live transcript and ask the app
            what you missed. The panel is still going.
          </p>
          <p>
            Our founder worked alongside{' '}
            <a className={styles.credit} href="https://abstractextraordinary.com/">
              Abstract - Extraordinary
            </a>{' '}
            on the app for four international investment summits. He led mobile development,
            designed the AI chat and helped turn the first version into a platform organisers
            could reuse and rebrand for the next event.
          </p>
          <div className={styles.actions}>
            <Link className={styles.button} href="/work/summit-platform">
              Read the summit case study <Arrow direction="right" />
            </Link>
          </div>
        </section>

        <section id="speak-x" className={`${styles.chapter} ${styles.product}`} data-pose={2 / 3}>
          <Label>02 / Our own products · Speak-X</Label>
          <h2>
            Three language platforms. <span>One engine.</span>
          </h2>
          <p className={styles.lead}>
            A clerk at the consulate asks where you were born. You know the answer. Then you try to
            say it in Hungarian.
          </p>
          <SpeakXExample />
          <p>
            Our AI tutor lets learners practise out loud before the interview. The situations,
            voices and prices vary across Hungarian, Slovenian and British English.
          </p>
          <p>
            We pay to attract learners in each market. We can test a new price for Slovenian
            lessons without touching the other two platforms. Fix a bug in the lesson engine and
            all three get the fix.
          </p>
          <p>
            We run all three ourselves. Every voice message costs us money, so the price has to
            work even when a learner practises every day.
          </p>
          <div className={styles.actions}>
            <Link className={styles.button} href="/our-products">
              Read the case study <Arrow direction="right" />
            </Link>
            <a
              className={styles.link}
              href="https://speak-x.com/"
              target="_blank"
              rel="noopener noreferrer"
            >
              Visit Speak-X <Arrow />
            </a>
          </div>
        </section>

        <Services />
        <WorkPhilosophy />

        <section className={styles.chapter} id="contact" data-pose={9}>
          <Label>Contact</Label>
          <h2>Every system has a switch nobody touches.</h2>
          <p className={styles.lead}>Show us yours.</p>
          <ContactForm />
        </section>

        <p className={styles.river}>And the name? Tisa is the river our founder grew up on.</p>
        <Footer />
      </main>
    </div>
  )
}
