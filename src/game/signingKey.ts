let key: Promise<CryptoKeyPair> | undefined

function database() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('dollector:' + (import.meta.env?.BASE_URL ?? '/') + ':signing', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('keys')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
    request.onblocked = () => {
      request.onsuccess = () => request.result.close()
      reject()
    }
  })
}

async function loadKey() {
  const subtle = globalThis.crypto?.subtle
  if (!subtle) throw new Error('Для подписи кода открой сайт через HTTPS или localhost.')
  const pair = await subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, false, [
    'sign',
    'verify',
  ])
  try {
    const db = await database()
    try {
      return await new Promise<CryptoKeyPair>((resolve, reject) => {
        const transaction = db.transaction('keys', 'readwrite')
        const store = transaction.objectStore('keys')
        const request = store.get('device')
        request.onsuccess = () => {
          if (request.result === undefined) store.add(pair, 'device')
        }
        transaction.oncomplete = () => resolve(request.result ?? pair)
        transaction.onabort = () => reject(transaction.error)
      })
    } finally {
      db.close()
    }
  } catch {
    return pair
  }
}

export async function signingKey(): Promise<CryptoKeyPair> {
  return (key ??= loadKey())
}
