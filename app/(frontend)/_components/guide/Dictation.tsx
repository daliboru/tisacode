'use client'

import { useEffect, useRef, useState } from 'react'
import styles from './entry.module.css'

interface Recognition {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onend: (() => void) | null
  onerror: (() => void) | null
  start(): void
  stop(): void
  abort(): void
}
type Constructor = new () => Recognition
function speech() {
  const w = window as Window & {
    SpeechRecognition?: Constructor
    webkitSpeechRecognition?: Constructor
  }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition
}

export default function Dictation({ insert }: { insert: (text: string) => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const current = useRef<Recognition | null>(null)
  const [supported, setSupported] = useState(false)
  const [language, setLanguage] = useState('en-GB')
  const [transcript, setTranscript] = useState('')
  const [listening, setListening] = useState(false)
  const [error, setError] = useState(false)

  function end() {
    const recognition = current.current
    current.current = null
    if (recognition) {
      recognition.onend = recognition.onerror = recognition.onresult = null
      recognition.abort()
    }
  }
  useEffect(() => {
    setSupported(!!speech())
    return end
  }, [])

  function start() {
    const Speech = speech()
    if (!Speech || current.current) return
    setError(false)
    const failed = () => {
      end()
      setListening(false)
      setError(true)
    }
    try {
      const r = new Speech()
      current.current = r
      r.lang = language
      r.continuous = true
      r.interimResults = true
      r.onresult = event => {
        const text = Array.from(event.results, result => result[0].transcript).join(' ')
        setTranscript((transcript + ' ' + text).trim())
      }
      r.onend = () => {
        current.current = null
        setListening(false)
      }
      r.onerror = failed
      setListening(true)
      r.start()
    } catch {
      failed()
    }
  }

  if (!supported) return null
  return (
    <>
      <button className={styles.mic} type="button" onClick={() => dialog.current?.showModal()}>
        <svg
          width="18"
          height="18"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden="true"
        >
          <rect x="7" y="1.5" width="6" height="11" rx="3" />
          <path d="M4 9.5a6 6 0 0 0 12 0M10 15.5V19M7 19h6" />
        </svg>
        Dictate
      </button>
      <dialog
        className={styles.dialog}
        ref={dialog}
        aria-labelledby="voice-title"
        onClose={() => {
          end()
          setListening(false)
          setTranscript('')
          setError(false)
        }}
      >
        <h2 id="voice-title">Dictate a draft</h2>
        <p>
          Your browser may send audio to its speech service for transcription. Leave out sensitive
          details. Review the text before adding it.
        </p>
        <label>
          Spoken language
          <select value={language} onChange={e => setLanguage(e.target.value)} disabled={listening}>
            <option value="en-GB">English</option>
            <option value="sr-RS">Srpski</option>
          </select>
        </label>
        <button
          className={styles.listen}
          type="button"
          onClick={() => {
            if (listening) current.current?.stop()
            else start()
          }}
        >
          {listening ? 'Stop dictation' : 'Start dictation'}
        </button>
        <label>
          Review transcript
          <textarea
            rows={4}
            value={transcript}
            readOnly={listening}
            onChange={e => setTranscript(e.target.value)}
          />
        </label>
        <div role="status">
          {error ? 'Dictation unavailable. You can keep typing.' : listening ? 'Listening…' : ''}
        </div>
        <div className={styles.dialogActions}>
          <button type="button" onClick={() => dialog.current?.close()}>
            Cancel
          </button>
          <button
            type="button"
            disabled={listening || !transcript.trim()}
            onClick={() => {
              dialog.current?.close()
              insert(transcript.trim())
            }}
          >
            Add to draft
          </button>
        </div>
      </dialog>
    </>
  )
}
