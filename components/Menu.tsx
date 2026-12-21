'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import styles from '@/app/(frontend)/editorial.module.css'
import { Arrow } from '@/app/(frontend)/_components/Editorial'
import Logo from './Logo'

export default function Menu() {
  const [open, setOpen] = useState(false)
  const menu = useRef<HTMLDivElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const closeOutside = (event: Event) => {
      if (!menu.current?.contains(event.target as Node)) setOpen(false)
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
        toggle.current?.focus()
      }
    }
    document.addEventListener('focusin', closeOutside)
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('focusin', closeOutside)
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('keydown', escape)
    }
  }, [open])

  return (
    <header className={styles.header}>
      <a
        className={styles.skip}
        href="#main"
        onClick={event => {
          const target = document.getElementById('main')
          if (!target) return
          event.preventDefault()
          target.tabIndex = -1
          target.focus({ preventScroll: true })
          target.scrollIntoView()
        }}
      >
        Skip to content
      </a>
      <Link href="/" aria-label="Tisacode home" className={styles.logo}>
        <Logo aria-hidden="true" />
      </Link>
      <nav className={styles.nav} aria-label="Main">
        <Link href="/#services">Services</Link>
        <div className={styles.work} ref={menu}>
          <button
            ref={toggle}
            type="button"
            aria-expanded={open}
            aria-controls="work-list"
            onClick={() => setOpen(!open)}
          >
            Work
            <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
              <path d="M2 4.5 6 8l4-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </button>
          <div hidden={!open} id="work-list" className={styles.dropdown}>
            <Link href="/work/summit-platform" onClick={() => setOpen(false)}>
              Summit platform <Arrow direction="right" />
            </Link>
            <Link href="/our-products" onClick={() => setOpen(false)}>
              Speak-X <Arrow direction="right" />
            </Link>
          </div>
        </div>
        <Link href="/#contact">
          Contact <Arrow />
        </Link>
      </nav>
    </header>
  )
}
