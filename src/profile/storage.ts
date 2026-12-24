import { readProfile, type Snapshot } from './code.ts'

type Stored = { id: string; code: string; updated: number }

function database() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('dollector:' + import.meta.env.BASE_URL + ':profiles', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('profiles', { keyPath: 'id' })
    request.onsuccess = () => {
      const db = request.result
      db.onversionchange = () => db.close()
      resolve(db)
    }
    request.onerror = () => reject(request.error)
  })
}

export async function savedProfiles() {
  const db = await database()
  const rows = await new Promise<Stored[]>((resolve, reject) => {
    const request = db.transaction('profiles').objectStore('profiles').getAll()
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
    db.close()
  })
  const results = await Promise.allSettled(
    rows
      .sort((a, b) => b.updated - a.updated)
      .map(async (row) => {
        const snapshot = await readProfile(row.code)
        if (snapshot.id !== row.id) throw new Error()
        return snapshot
      }),
  )
  const profiles = results.flatMap((result) => (result.status === 'fulfilled' ? [result.value] : []))
  return { profiles, damaged: profiles.length !== rows.length }
}

export class Conflict extends Error {
  constructor() {
    super('В другой вкладке профиль изменился. Правки не сохранены. Обнови страницу и повтори их.')
  }
}

export async function storeProfile(next: Snapshot | undefined, previous?: Snapshot) {
  const id = (next ?? previous)!.id
  const db = await database()
  return new Promise<void>((resolve, reject) => {
    const transaction = db.transaction('profiles', 'readwrite')
    const profiles = transaction.objectStore('profiles')
    const request = profiles.get(id)
    let conflict = false
    request.onsuccess = () => {
      if (request.result?.code !== previous?.code) {
        conflict = true
        transaction.abort()
      } else if (next) profiles.put({ id, code: next.code, updated: Date.now() })
      else profiles.delete(id)
    }
    transaction.oncomplete = () => resolve()
    transaction.onabort = () => reject(conflict ? new Conflict() : transaction.error)
    db.close()
  })
}
