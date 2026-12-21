import type { Metadata } from 'next'
import Image from 'next/image'
import Menu from '@/components/Menu'
import cover from '@/public/images/our-products.webp'
import Footer from '../_components/landing/Footer'
import SpeakXCaseStudy from '../_components/our-products/SpeakXCaseStudy'
import { Arrow, Label } from '../_components/Editorial'
import styles from '../editorial.module.css'

export const metadata: Metadata = {
  title: 'Tisacode - our products',
  description:
    'How Tisacode built and runs Speak-X, three language platforms with one AI tutoring engine, shared billing and room to test prices in each market.',
}

export default function OurProductsPage() {
  return (
    <div className={styles.spread} id="top">
      <Menu />
      <aside className={styles.cover}>
        <Image
          src={cover}
          alt=""
          fill
          sizes="(max-width: 799px) 100vw, 50vw"
          placeholder="blur"
          priority
        />
        <div>Three language platforms. One engine.</div>
        <a
          className={styles.link}
          href="https://speak-x.com/"
          target="_blank"
          rel="noopener noreferrer"
        >
          Open Speak-X <Arrow />
        </a>
      </aside>
      <main id="main" className={styles.copy}>
        <div className={styles.intro}>
          <Label>Our products · Case study 01</Label>
          <h1>Speak-X.</h1>
          <p>
            We run Speak-X ourselves. The people who design the AI tutor also have to work out how
            much conversation a monthly subscription can pay for.
          </p>
        </div>
        <SpeakXCaseStudy />
        <Footer />
      </main>
    </div>
  )
}
