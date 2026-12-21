import { projectSchema, type Project } from './project'

export interface ProjectRepository {
  all(): Promise<Project[]>
  save(project: Project, expected?: number): Promise<void>
  remove(id: string, expected: number): Promise<void>
}

// One transaction per write, including the revision check. Older tabs must
// never overwrite newer work or recreate a deleted project on autosave.
export const browserRepository: ProjectRepository = {
  async all() {
    const rows = await transaction<unknown[]>('readonly', (store, done) => {
      const request = store.getAll()
      request.onsuccess = () => done(request.result)
    })
    return rows.flatMap(row => {
      const checked = projectSchema.safeParse(row)
      return checked.success ? [checked.data] : []
    })
  },
  save(project, expected) {
    return write(project.id, expected, project)
  },
  remove(id, expected) {
    return write(id, expected)
  },
}

function write(id: string, expected?: number, project?: Project) {
  return transaction<void>('readwrite', (store, done) => {
    const request = store.get(id)
    request.onsuccess = () => {
      if (request.result?.revision !== expected) {
        store.transaction.abort()
        return
      }
      if (project) store.put(project)
      else store.delete(id)
      done()
    }
  })
}

function transaction<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore, done: (v: T) => void) => void,
) {
  return new Promise<T>((resolve, reject) => {
    const open = indexedDB.open('tisacode-guide', 1)
    let expired = false
    const timeout = setTimeout(() => {
      expired = true
      reject(new Error('Storage unavailable'))
    }, 4000)
    open.onupgradeneeded = () => open.result.createObjectStore('projects', { keyPath: 'id' })
    open.onerror = () => {
      clearTimeout(timeout)
      reject(open.error)
    }
    open.onsuccess = () => {
      clearTimeout(timeout)
      const db = open.result
      // If the browser unblocked the database after our timeout, never apply
      // the write we already reported as failed to the visitor.
      if (expired) return db.close()
      let value: T
      const tx = db.transaction('projects', mode)
      tx.oncomplete = () => resolve(value)
      tx.onabort = () => reject(new Error('Storage changed or unavailable'))
      run(tx.objectStore('projects'), result => {
        value = result
      })
      db.close()
    }
  })
}
