import type { ReactNode } from 'react'
import styles from '../editorial.module.css'

export function Arrow({ direction = 'out' }: { direction?: 'down' | 'up' | 'out' | 'right' }) {
  const angle = { down: 90, up: -90, out: -45, right: 0 }[direction]
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M2 10h16m-7-7 7 7-7 7"
        stroke="currentColor"
        strokeWidth="1.6"
        transform={`rotate(${angle} 10 10)`}
      />
    </svg>
  )
}

export function Label({ children }: { children: ReactNode }) {
  return <div className={styles.label}>{children}</div>
}
