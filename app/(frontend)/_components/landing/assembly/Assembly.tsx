'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import machine from '@/public/images/machine.webp'
import parts from '@/public/images/machine-parts.webp'
import { Arrow } from '../../Editorial'
import { height, makeRenderer, width } from './draw'
import styles from './assembly.module.css'

const phases = ['The whole', 'Deconstruction', 'Understanding', 'Rewiring', 'Reassembled']

export default function Assembly() {
  const panel = useRef<HTMLElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [phase, setPhase] = useState(0)
  const [next, setNext] = useState('#work')

  useEffect(() => {
    const container = panel.current!
    const element = canvas.current!
    const context = element.getContext('2d')
    const main = document.getElementById('main')!
    const sections = Array.from(main.querySelectorAll<HTMLElement>('section[id]'))
    const poses = Array.from(main.querySelectorAll<HTMLElement>('[data-pose]'))
    const rules = main.querySelectorAll<HTMLElement>('li[data-pose]')
    const mobile = matchMedia('(max-width: 799px)')
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    let atlas: HTMLImageElement | undefined
    let draw: ReturnType<typeof makeRenderer> | undefined
    let anchors: { y: number; link: string }[] = []
    let stops: { y: number; pose: number }[] = []
    let active: HTMLElement | undefined
    let frame = 0
    let lastStep = -1

    // Map document positions, never wheel deltas, to the assembly. A scroll in
    // either direction, a restored tab and a deep link all produce the same pose.
    function paint() {
      frame = 0
      const scroll = Math.max(0, window.scrollY)
      setNext(anchors.find(anchor => anchor.y > scroll + 1)?.link ?? '#top')

      const i = stops.findLastIndex(stop => stop.y <= scroll)
      const from = stops[i]
      const to = stops[i + 1]
      const step = to
        ? from.pose + ((scroll - from.y) / (to.y - from.y)) * (to.pose - from.pose)
        : from.pose
      if (step === lastStep) return
      lastStep = step
      setPhase(step < 0.48 ? 0 : step < 1.65 ? 1 : step < 7.45 ? 2 : step < 8.8 ? 3 : 4)
      const rule = rules[Math.round(step) - 2]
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
      if (!container.isConnected) return
      const top = mobile.matches ? container.offsetHeight : 0
      const focus = top + (window.innerHeight - top) * 0.46
      const end = document.documentElement.scrollHeight - window.innerHeight
      const margin = parseFloat(getComputedStyle(sections[0]).scrollMarginTop)
      // Caption links follow native anchor destinations, independent of the
      // drawing. A long chapter can span a fraction of a pose, or several.
      anchors = sections.map(section => ({
        link: '#' + section.id,
        y: Math.min(end, window.scrollY + section.getBoundingClientRect().top - margin),
      }))
      stops = [{ y: 0, pose: 0 }]
      poses.forEach((element, index) => {
        const rect = element.getBoundingClientRect()
        // Centre the rules in the visible area. On short screens a chapter
        // must reach its pose by the time its native anchor comes to rest.
        const offset = element.matches('li')
          ? focus - Math.min(rect.height / 2, 155)
          : Math.max(margin, focus - 155)
        const position = window.scrollY + rect.top - offset
        // Reserve a distinct stop even on very tall displays.
        const limit = end - (poses.length - index - 1)
        const y = Math.max(stops[index].y + 1, Math.min(limit, position))
        stops.push({ y, pose: Number(element.dataset.pose) })
      })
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
    poses.forEach(element => observer.observe(element))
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
          {phases[phase]}
        </span>
        <Link href={next}>
          {next === '#top' ? 'Back to top' : 'Scroll to rewire'}
          <Arrow direction={next === '#top' ? 'up' : 'down'} />
        </Link>
      </div>
    </aside>
  )
}
