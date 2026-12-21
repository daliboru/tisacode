'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import machine from '@/public/images/machine.webp'
import parts from '@/public/images/machine-parts.webp'
import { Arrow } from '../../Editorial'
import { height, makeRenderer, width } from './draw'
import styles from './assembly.module.css'

const phases = [
  { name: 'The whole', link: '#services' },
  { name: 'Deconstruction', link: '#approach' },
  { name: 'Understanding', link: '#speak-x' },
  { name: 'Rewiring', link: '#contact' },
  { name: 'Reassembled', link: '#top' },
]

export default function Assembly() {
  const panel = useRef<HTMLElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [phase, setPhase] = useState(0)

  useEffect(() => {
    const element = canvas.current!
    const context = element.getContext('2d')
    const main = document.getElementById('main')!
    const sections = Array.from(main.querySelectorAll<HTMLElement>('[data-step]'))
    const mobile = matchMedia('(max-width: 799px)')
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    let atlas: HTMLImageElement | undefined
    let draw: ReturnType<typeof makeRenderer> | undefined
    let stops: number[] = []
    let active: HTMLElement | undefined
    let frame = 0
    let lastStep = -1

    // Map document positions, never wheel deltas, to the assembly. A scroll in
    // either direction, a restored tab and a deep link all produce the same pose.
    function paint() {
      frame = 0
      const scroll = Math.max(0, window.scrollY)
      const i = stops.findIndex(position => position > scroll)
      const step =
        i < 1 ? stops.length - 1 : i - 1 + (scroll - stops[i - 1]) / (stops[i] - stops[i - 1])
      if (step === lastStep) return
      lastStep = step
      setPhase(step < 0.48 ? 0 : step < 1.65 ? 1 : step < 7.45 ? 2 : step < 8.8 ? 3 : 4)
      const rule = sections[Math.round(step) - 1]
      if (active !== rule) {
        active?.removeAttribute('data-active')
        active = rule
        active?.setAttribute('data-active', '')
      }
      if (!draw || reduced.matches) return
      draw(step)
      if (element.dataset.ready === undefined) element.dataset.ready = ''
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(paint)
    }

    function measure() {
      const top = mobile.matches ? panel.current!.offsetHeight : 0
      const focus = top + (window.innerHeight - top) * 0.46
      const end = document.documentElement.scrollHeight - window.innerHeight
      stops = [
        0,
        ...sections.map((section, index) => {
          const rect = section.getBoundingClientRect()
          // Reserve a distinct stop even on very tall displays.
          const limit = end - (sections.length - index - 1)
          return Math.min(
            limit,
            Math.max(index + 1, window.scrollY + rect.top + Math.min(rect.height / 2, 155) - focus),
          )
        }),
      ]
      if (context && !reduced.matches) {
        // Keep the server-rendered poster visible until the moving parts are
        // ready. Reduced motion and failed image requests both keep the poster.
        if (!atlas) {
          const image = new window.Image()
          image.onload = () => {
            draw = makeRenderer(context, image)
            lastStep = -1
            schedule()
          }
          atlas = image
          image.src = parts.src
        }
        const density = Math.min(2, Math.max(1.5, window.devicePixelRatio))
        const fitted = Math.min(element.clientWidth, (element.clientHeight * width) / height)
        const size = Math.min(width * 2, Math.round(fitted * density))
        if (size !== element.width) {
          element.width = size
          element.height = Math.round((size * height) / width)
          context.setTransform(size / width, 0, 0, element.height / height, 0, 0)
        }
      } else {
        delete element.dataset.ready
      }
      lastStep = -1
      schedule()
    }

    const observer = new ResizeObserver(measure)
    observer.observe(main)
    observer.observe(element)
    sections.forEach(section => observer.observe(section))
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', measure)
    reduced.addEventListener('change', measure)
    measure()
    return () => {
      cancelAnimationFrame(frame)
      if (atlas) atlas.onload = null
      active?.removeAttribute('data-active')
      observer.disconnect()
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', measure)
      reduced.removeEventListener('change', measure)
    }
  }, [])

  return (
    <aside className={styles.panel} ref={panel} aria-label="The invention machine">
      <div className={styles.statement}>
        Wired <span>to be</span> <br />
        rewired.
      </div>
      <div className={styles.stage} aria-hidden="true">
        <div className={styles.model}>
          <canvas ref={canvas} width={width} height={height} />
          <Image src={machine} alt="" unoptimized priority />
        </div>
        <i />
        <i />
        <i />
        <i />
      </div>
      <div className={styles.caption}>
        <span>
          <b>Fig. 0{phase + 1}</b>
          <i />
          {phases[phase].name}
        </span>
        <a href={phases[phase].link}>
          {phase === 4 ? 'Back to top' : 'Scroll to rewire'}
          <Arrow direction={phase === 4 ? 'up' : 'down'} />
        </a>
      </div>
    </aside>
  )
}
