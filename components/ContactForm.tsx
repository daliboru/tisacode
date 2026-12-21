'use client'

import { useForm, ValidationError } from '@formspree/react'
import { useState } from 'react'
import { Arrow } from '@/app/(frontend)/_components/Editorial'
import styles from '@/app/(frontend)/editorial.module.css'

const formId = 'xyzyezgv'

function ContactForm({ summary }: { summary?: string }) {
  const [state, handleSubmit] = useForm(formId)
  const [message, setMessage] = useState('')

  if (state.succeeded) {
    return (
      <p role="status" className={styles.success}>
        Got it. We’ll take a look at the wiring.
      </p>
    )
  }

  return (
    <form
      className={styles.form}
      onSubmit={handleSubmit}
      method="post"
      action={`https://formspree.io/f/${formId}`}
    >
      <label htmlFor="email">Your email</label>
      <input id="email" type="email" name="email" autoComplete="email" required />
      <ValidationError prefix="Email" field="email" errors={state.errors} />
      <label htmlFor="message">What’s going on?</label>
      {summary && (
        <button
          type="button"
          className={styles.link}
          onClick={() => setMessage(message ? '' : summary)}
        >
          {message ? 'Clear message' : 'Add a suggested summary'}
        </button>
      )}
      <textarea
        id="message"
        name="message"
        rows={summary ? 7 : 4}
        required
        value={message}
        onChange={event => setMessage(event.target.value)}
      />
      <ValidationError prefix="Message" field="message" errors={state.errors} />
      <div role="alert">
        <ValidationError errors={state.errors} />
      </div>
      <button className={styles.button} type="submit" disabled={state.submitting}>
        {state.submitting ? 'Sending…' : 'Send message'} <Arrow />
      </button>
    </form>
  )
}

export default ContactForm
