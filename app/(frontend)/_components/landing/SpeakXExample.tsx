'use client'

import { useState } from 'react'
import Image from 'next/image'
import cover from '@/public/images/our-products.webp'
import styles from '../../editorial.module.css'

const questions = [
  { lang: 'hu', label: 'Hungarian', question: 'Hol született?' },
  { lang: 'sl', label: 'Slovenian', question: 'Kje ste se rodili?' },
  { lang: 'en-GB', label: 'English', question: 'Where were you born?' },
]

export default function SpeakXExample() {
  const [active, setActive] = useState(questions[0])

  return (
    <figure
      className={styles.example}
      aria-label="An interview question in the three Speak-X languages"
    >
      <figcaption aria-live="polite" lang={active.lang}>
        {active.question}
      </figcaption>
      <Image src={cover} fill alt="" sizes="(max-width: 799px) 90vw, 43vw" placeholder="blur" />
      <div role="group" aria-label="Question language">
        {questions.map(item => (
          <button
            key={item.lang}
            type="button"
            aria-pressed={active === item}
            onClick={() => setActive(item)}
          >
            {item.label}
          </button>
        ))}
      </div>
    </figure>
  )
}
