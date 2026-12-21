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
import styles from './editorial.module.css'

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
            We help founders figure out what’s worth building and bring it to market. We also
            untangle the software established businesses have outgrown.
          </p>
          <div className={styles.actions}>
            <a className={styles.button} href="#contact">
              Let’s talk <Arrow />
            </a>
            <a className={styles.link} href="#approach">
              How we work <Arrow direction="down" />
            </a>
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

        <Services />
        <WorkPhilosophy />

        <section id="speak-x" className={styles.chapter} data-step>
          <Label>Our products · Speak-X</Label>
          <h2>Three language platforms. One engine.</h2>
          <p className={styles.lead}>
            We wanted to find out how much of a software product you actually need to rebuild when
            entering a new market.
          </p>
          <p>So we built Speak-X.</p>
          <p>
            A clerk at the consulate asks where you were born. You know the answer. Then you try to
            say it in Hungarian.
          </p>
          <SpeakXExample />
          <p>
            Our AI tutor gives learners a chance to practise that conversation out loud before the
            interview. The situations, voices and prices vary across Hungarian, Slovenian and
            British English. We built the lesson engine, progress tracking and billing once.
          </p>
          <p>
            We can test a new price for Slovenian lessons without touching the other two platforms.
            Fix a bug in the lesson engine and all three get the fix.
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

        <section className={styles.chapter} id="contact" data-step>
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
