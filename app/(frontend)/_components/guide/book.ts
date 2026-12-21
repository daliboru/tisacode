import {
  providerIdSchema,
  responseSchema,
  type Mode,
  type ProviderId,
  type Turn,
} from '@/lib/guide/contracts'
import {
  apply,
  createProject,
  importProject,
  pending,
  record,
  switchMode,
  ticket,
  type Entry,
  type Project,
} from '@/lib/guide/project'
import { buildTurn } from '@/lib/guide/turn'
import type { ProjectRepository } from '@/lib/guide/repository'

type Save = 'temporary' | 'saving' | 'saved' | 'failed'
type Item = { project: Project; save: Save }
type State = {
  items: Item[]
  selected: 'new' | 'projects' | string
  ready: boolean
  provider?: ProviderId
  storageError: boolean
  busy: boolean
  error: string
}

const pointer = 'tisacode.current'
const problems: Record<number, string> = {
  429: 'The guide has reached its usage limit. Try again later or use the worksheet.',
  409: 'That request is already in progress. Your work is here.',
  413: 'There is too much text for one turn. Shorten the latest entry.',
  502: 'The answer didn’t pass our checks. Your work is here.',
  504: 'The guide took too long. Your work is here.',
}

class RequestFailure extends Error {}
class ProviderChanged extends RequestFailure {
  constructor(readonly provider?: ProviderId) {
    super('The advice provider changed. Check where your project will go before trying again.')
  }
}

async function live(turn: Turn, signal: AbortSignal, provider?: ProviderId) {
  if (!provider) throw new RequestFailure('Live advice is unavailable. Your last entry is here.')
  const response = await fetch('/api/guide', {
    method: 'POST',
    body: JSON.stringify(turn),
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json', 'X-Guide-Provider': provider },
    signal,
  })
  if (response.status === 412) {
    const next = providerIdSchema.safeParse((await response.json())?.provider)
    throw new ProviderChanged(next.success ? next.data : undefined)
  }
  if (!response.ok) throw new RequestFailure(problems[response.status])
  const result = responseSchema.parse(await response.json())
  if (result.provider !== provider) throw new RequestFailure()
  return result
}

// One instance per mounted frontend. Session-only work survives client navigation,
// never SSR requests, and is only written after the user opts in for that project.
export class Book {
  private state: State = {
    items: [],
    selected: 'new',
    ready: false,
    storageError: false,
    busy: false,
    error: '',
  }
  private listeners = new Set<() => void>()
  private loaded = false
  private running?: AbortController
  private versions = new Map<string, number>()
  private writes = Promise.resolve()
  private repository: ProjectRepository
  private generate: typeof live

  constructor(repository: ProjectRepository, generate = live) {
    this.repository = repository
    this.generate = generate
  }

  subscribe = (fn: () => void) => {
    this.listeners.add(fn)
    return () => {
      this.listeners.delete(fn)
    }
  }
  snapshot = () => this.state

  private set(patch: Partial<State>) {
    this.state = { ...this.state, ...patch }
    this.listeners.forEach(fn => fn())
  }

  async checkProvider(signal: AbortSignal) {
    try {
      const res = await fetch('/api/guide', { cache: 'no-store', signal })
      const data = res.ok ? await res.json() : null
      const id = providerIdSchema.safeParse(data?.provider)
      if (!signal.aborted)
        this.set({ provider: data?.available === true && id.success ? id.data : undefined })
    } catch {
      if (!signal.aborted) this.set({ provider: undefined })
    }
  }

  async load() {
    if (this.loaded) return
    this.loaded = true
    try {
      const projects = await this.repository.all()
      const items = projects.map(project => {
        this.versions.set(project.id, project.revision)
        return { project, save: 'saved' as const }
      })
      let selected = 'new'
      try {
        const id = sessionStorage.getItem(pointer)
        if (id && this.versions.has(id)) selected = id
      } catch {
        /* Projects remain accessible from the library. */
      }
      this.set({ items, selected, ready: true })
    } catch {
      this.set({ storageError: true, ready: true })
    }
  }

  private remember() {
    try {
      if (this.versions.has(this.state.selected))
        sessionStorage.setItem(pointer, this.state.selected)
      else sessionStorage.removeItem(pointer)
    } catch {
      /* The pointer is optional. */
    }
  }

  select(id: string) {
    this.running?.abort()
    this.running = undefined
    this.set({ selected: id, busy: false, error: '' })
    this.remember()
  }

  start(idea: string, mode: Mode) {
    if (!this.state.ready) return
    const project = createProject(idea, mode)
    this.add(project)
    void this.run()
  }

  private add(project: Project) {
    this.select(project.id)
    this.set({ items: [{ project, save: 'temporary' }, ...this.state.items] })
  }

  import(json: string) {
    this.add(importProject(json))
  }

  private item(id = this.state.selected) {
    return this.state.items.find(i => i.project.id === id)
  }

  private put(item: Item) {
    this.set({ items: this.state.items.map(i => (i.project.id === item.project.id ? item : i)) })
  }

  private persist(project: Project) {
    const id = project.id
    this.put({ project, save: 'saving' })
    this.writes = this.writes.then(async () => {
      // Coalesce keystrokes queued behind a write.
      const current = this.item(id)
      if (current?.project !== project || current.save !== 'saving') return
      try {
        await this.repository.save(project, this.versions.get(id))
        this.versions.set(id, project.revision)
        this.remember()
        if (this.item(id)?.project === project) this.put({ project, save: 'saved' })
      } catch {
        if (this.item(id)?.project === project) this.put({ project, save: 'failed' })
      }
    })
  }

  save() {
    const item = this.item()
    if (item) this.persist(item.project)
  }

  async remove(id: string, keepInTab = false) {
    const item = this.item(id)
    if (!item) return
    if (this.state.selected === id) this.cancel()
    await this.writes
    const version = this.versions.get(id)
    if (version !== undefined) {
      try {
        await this.repository.remove(id, version)
        this.versions.delete(id)
      } catch {
        this.set({ error: 'Could not remove the saved copy. Check other tabs or browser storage.' })
        return
      }
    }
    if (keepInTab) this.put({ ...item, save: 'temporary' })
    else {
      if (this.state.selected === id) this.select('projects')
      this.set({ items: this.state.items.filter(i => i.project.id !== id) })
    }
    this.remember()
  }

  change(project: Project) {
    const item = this.item()
    if (!item || item.project.id !== project.id || item.project.revision >= project.revision) return
    if (this.running) this.cancel()
    if (item.save === 'saved' || item.save === 'saving') this.persist(project)
    else this.put({ project, save: item.save })
  }

  cancel() {
    this.running?.abort()
    this.running = undefined
    this.set({ busy: false, error: '' })
  }

  async run(entry?: Entry, mode?: 'worksheet' | 'live') {
    const item = this.item()
    if (this.running || !item) return
    const controller = new AbortController()
    try {
      let p = item.project
      if (mode) p = switchMode(p, mode)
      if (entry) p = record(p, entry)
      if (!pending(p)) return
      if (p !== item.project) this.change(p)
      this.running = controller
      this.set({ busy: true, error: '' })
      const expected = ticket(p)
      const turn = buildTurn(p, expected)
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(32_000)])
      const response =
        p.mode === 'live'
          ? await this.generate(turn, signal, this.state.provider)
          : (await import('@/lib/guide/worksheet')).runWorksheet(turn, p.mode)
      if (controller !== this.running) return
      signal.throwIfAborted()
      const current = this.item()?.project
      if (!current) return
      const updated = apply(current, expected, response)
      this.running = undefined
      if (updated === current)
        throw new RequestFailure('That reply no longer matches the current project.')
      this.change(updated)
    } catch (error) {
      if ((this.running && this.running !== controller) || controller.signal.aborted) return
      const message =
        error instanceof RequestFailure && error.message
          ? error.message
          : 'The guide couldn’t finish this step. Your work is here. Try again or export a backup.'
      // Update the notice and leave the turn pending for an explicit choice.
      this.set({
        error: message,
        ...(error instanceof ProviderChanged && { provider: error.provider }),
      })
    } finally {
      if (this.running === controller || !this.running) {
        this.running = undefined
        this.set({ busy: false })
      }
    }
  }
}
