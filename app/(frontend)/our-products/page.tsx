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
    'Software we built for ourselves. Case study: Speak-X, three language platforms on one engine, where you speak from the first lesson.',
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
        <div>Start at the last chapter.</div>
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
          <Label>Our products</Label>
          <h1>Software we built for ourselves.</h1>
          <p>
            We’ll tell you the way we’d tell a client story. What was wrong, what we did and what
            came out.
          </p>
        </div>
        <SpeakXCaseStudy />
        <Footer />
      </main>
    </div>
  )
}
