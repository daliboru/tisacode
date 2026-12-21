'use client'

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react'
import { usePathname } from 'next/navigation'
import type { ProviderId } from '@/lib/guide/contracts'
import { browserRepository } from '@/lib/guide/repository'
import { Book } from './book'

type Session = {
  book: Book
  draft: string
  setDraft: (value: string) => void
  draftProvider?: ProviderId | null
}
const Context = createContext<Session | null>(null)

export function GuideSession({ children }: { children: ReactNode }) {
  const [book] = useState(() => new Book(browserRepository))
  const [draft, setText] = useState('')
  const [draftProvider, setDraftProvider] = useState<ProviderId | null>()
  const path = usePathname()
  const active = path === '/' || path === '/guide'
  function setDraft(value: string) {
    // Pin the first non-empty edit to the notice shown then. A late check
    // cannot upgrade a worksheet draft or send it to a different provider.
    if (!value.trim()) setDraftProvider(undefined)
    else if (draftProvider === undefined) setDraftProvider(book.snapshot().provider ?? null)
    setText(value)
  }
  useEffect(() => {
    if (!active) return
    void book.load()
    const controller = new AbortController()
    void book.checkProvider(controller.signal)
    return () => controller.abort()
  }, [book, active])
  return (
    <Context.Provider value={{ book, draft, setDraft, draftProvider }}>{children}</Context.Provider>
  )
}

export function useGuide() {
  const session = useContext(Context)!
  const { book } = session
  const state = useSyncExternalStore(book.subscribe, book.snapshot, book.snapshot)
  return { ...session, ...state, item: state.items.find(i => i.project.id === state.selected) }
}

export const providerName = { openai: 'OpenAI', deepseek: 'DeepSeek' }

export function ModelNotice() {
  const { provider } = useGuide()
  if (!provider) return <>Live advice is unavailable. You can continue with the worksheet.</>
  return (
    <>
      For live advice, your brief, answers, results and relevant earlier decisions go to{' '}
      {providerName[provider]}. Leave out personal or sensitive details.
    </>
  )
}
