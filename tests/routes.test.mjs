import test from 'node:test'
import assert from 'node:assert/strict'
import { editionPath, pagePath, sectionOf, sharePath } from '../src/game/routes.ts'

const origin = 'https://example.org'
const paths = {
  play: '',
  catalog: 'catalog/',
  profile: 'profile/',
  build: 'collection/',
  cup: 'championship/',
  guess: 'prediction/',
  cases: 'boxes/',
  replay: 'replay/',
  wishlist: 'wishlist/',
  tier: 'tier-list/',
  share: 'share/',
}

test('public URLs round trip at the domain root and under a Pages project', () => {
  for (const base of ['/', '/Dollector', '/Dollector/']) {
    const root = base.endsWith('/') ? base : base + '/'
    for (const [section, path] of Object.entries(paths)) {
      const url = pagePath(section, base)
      assert.equal(url, root + path)
      assert.equal(sectionOf(new URL(url, origin), base), section)
    }
    const edition = editionPath('HGK12', base)
    assert.equal(edition, root + 'catalog/HGK12/')
    assert.equal(sectionOf(new URL(edition, origin), base), 'catalog')
    const code = 'DL-A-123+4&5#6'
    const link = new URL(sharePath(code, base), origin)
    assert.equal(link.pathname, root + 'share/')
    assert.equal(link.hash, '')
    assert.equal(link.searchParams.get('code'), code)
    assert.equal(sectionOf(link, base), 'share')
  }
})

test('old bookmarks resolve to the matching sections', () => {
  const base = '/Dollector/'
  const resolve = (path) => sectionOf(new URL(base + path, origin), base)
  for (const name of ['play', 'build', 'cup', 'guess', 'cases', 'replay', 'wishlist', 'tier'])
    assert.equal(resolve('#' + name), name)
  assert.equal(resolve('archive/'), 'catalog')
  assert.equal(resolve('archive/#HGK12'), 'catalog')
  for (const path of ['#code', '#code=DL-A', '#together=DL-A', 'archive/#code=DL-A', '?code=DL-A'])
    assert.equal(resolve(path), 'share')
})
