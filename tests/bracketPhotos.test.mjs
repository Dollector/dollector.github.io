import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { medal } from '../src/art/medals.ts'
import unpictured from '../src/data/unpictured.json' with { type: 'json' }
import { bracketPhotos } from '../src/game/bracketPhotos.ts'

test('cup portraits reuse archive thumbnails, retry originals and keep the whole photo visible', async (t) => {
  const requests = []
  const draw = t.mock.fn()
  const close = t.mock.fn()
  const jpeg = 'data:image/jpeg;base64,/9j/2Q=='
  globalThis.createImageBitmap = async () => ({ width: 192, height: 384, close })
  globalThis.document = {
    createElement: () => ({
      getContext: () => ({ fillRect() {}, drawImage: draw }),
      toDataURL: (type) => (type === 'image/jpeg' ? jpeg : ''),
    }),
  }
  t.after(() => {
    delete globalThis.createImageBitmap
    delete globalThis.document
  })
  const photo = 'https://1.bp.blogspot.com/s1600/cover.jpg'
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (url === '/records/EAH/0.json')
      return Response.json({
        'EAH-1': ['', [photo], '', []],
        'EAH-2': ['', [photo], '', []],
        'EAH-3': ['', ['https://example.com/invalid.svg'], '', []],
      })
    requests.push([url, options.mode])
    if (url.includes('/s192/')) throw new TypeError('CORS')
    const type = url === photo ? 'image/png' : 'image/svg+xml'
    return new Response('fixture', { headers: { 'Content-Type': type } })
  })
  const progress = t.mock.fn()
  const pool = ['EAH-1', 'EAH-2', 'EAH-3']
  const photos = await bracketPhotos(pool, new AbortController().signal, progress)
  assert.equal(photos.get('EAH-1'), jpeg)
  assert.equal(photos.get('EAH-2'), jpeg)
  assert.ok(!photos.has('EAH-3'))
  assert.deepEqual(
    requests.filter(([url]) => url.endsWith('.jpg')),
    [
      [photo.replace('/s1600/', '/s192/'), 'cors'],
      [photo, 'cors'],
    ],
  )
  assert.equal(draw.mock.callCount(), 1)
  assert.deepEqual(draw.mock.calls[0].arguments.slice(1), [48, 0, 96, 192])
  assert.equal(close.mock.callCount(), 1)
  assert.equal(progress.mock.callCount(), pool.length)
})

test('cup portraits keep local JPEGs and use medals for releases without photos', async (t) => {
  const image = readFileSync(new URL('../public/portraits/HGK12.jpg', import.meta.url))
  const jpeg = 'data:image/jpeg;base64,' + image.toString('base64')
  globalThis.FileReader = class {
    readAsDataURL(blob) {
      if (blob.size === image.length) this.result = jpeg
      this.onload()
    }
  }
  t.after(() => delete globalThis.FileReader)
  const request = t.mock.method(
    globalThis,
    'fetch',
    async () => new Response(image, { headers: { 'Content-Type': 'image/jpeg' } }),
  )
  const pool = ['HGK12', ...unpictured.slice(0, 1)]
  const photos = await bracketPhotos(pool, new AbortController().signal, () => {})
  assert.equal(request.mock.callCount(), 1)
  assert.equal(request.mock.calls[0].arguments[0], '/portraits/HGK12.jpg')
  assert.equal(photos.get('HGK12'), jpeg)
  if (unpictured.length) assert.equal(photos.get(unpictured[0]), medal(unpictured[0]))
})

test('aborting a cup stops portrait retries and progress updates', async (t) => {
  const controller = new AbortController()
  const progress = t.mock.fn()
  const request = t.mock.method(globalThis, 'fetch', async (url) => {
    if (url === '/records/MLP/0.json')
      return Response.json({ 'MLP-1': ['', ['https://1.bp.blogspot.com/s1600/cover.jpg'], '', []] })
    controller.abort()
    throw controller.signal.reason
  })
  const photos = await bracketPhotos(['MLP-1'], controller.signal, progress)
  assert.equal(request.mock.callCount(), 2)
  assert.equal(photos.size, 0)
  assert.equal(progress.mock.callCount(), 0)
})
