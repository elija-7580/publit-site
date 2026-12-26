// SPDX-License-Identifier: LicenseRef-AllRightsReserved
// SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { parse } from 'parse5'
import { pages } from './pages.mjs'

const origin = 'https://publit.eu'
const privatePages = new Set(['/messe/', '/open/'])
const catalog = new Map(pages.map(page => [origin + page.path, inspect(page.file)]))

function inspect(file) {
  const result = { canonical: [], alternates: new Map(), blocks: [], noindex: false }
  function visit(node) {
    const attr = Object.fromEntries((node.attrs ?? []).map(({ name, value }) => [name, value]))
    if (node.tagName === 'html') result.lang = attr.lang?.toLowerCase()
    if (node.tagName === 'meta' && attr.name === 'robots' && /\bnoindex\b/i.test(attr.content)) result.noindex = true
    if (node.tagName === 'meta' && attr.property === 'og:locale') result.locale = attr.content
    if (node.tagName === 'link' && attr.rel === 'canonical') result.canonical.push(attr.href)
    if (node.tagName === 'link' && attr.rel === 'alternate' && attr.hreflang !== undefined) {
      const code = attr.hreflang.toLowerCase()
      assert(!result.alternates.has(code), file + ': duplicate hreflang ' + code)
      result.alternates.set(code, attr.href)
    }
    // A JSON-LD script can also be in the body (e.g. /wuensche/).
    if (node.tagName === 'script' && attr.type === 'application/ld+json') {
      result.blocks.push(node.childNodes.map(child => child.value).join(''))
    }
    for (const child of node.childNodes ?? []) visit(child)
  }
  visit(parse(readFileSync(file, 'utf8')))
  return result
}

test('published URLs, languages and reciprocal hreflang clusters', () => {
  assert(catalog.size > 0)
  assert.equal(catalog.size, pages.length, 'duplicate page paths')
  for (const page of pages) {
    const url = origin + page.path
    const { lang, locale, noindex, canonical, alternates } = catalog.get(url)
    assert.equal(lang, page.lang.toLowerCase(), url + ': html[lang]')
    if (locale) assert.equal(locale.split('_')[0], lang.split('-')[0], url + ': og:locale')
    assert.equal(noindex, privatePages.has(page.path), url + ': robots noindex')
    if (!noindex || canonical.length) assert.deepEqual(canonical, [url], url + ': self canonical')
    if (noindex) continue

    // German pages with inline translations and standalone beta pages have no other URL.
    if (!alternates.size && (lang === 'de' || ['/iphone/', '/android/'].includes(page.path))) continue
    for (const code of ['de', 'en', 'x-default']) assert(alternates.has(code), url + ': missing hreflang ' + code)
    assert.equal(alternates.get(lang), url, url + ': self hreflang')
    for (const [code, href] of alternates) {
      const peer = catalog.get(href)
      const pair = url + ' → ' + code + ' ' + href
      assert(peer && !peer.noindex, pair + ': missing or not indexable')
      if (code !== 'x-default') assert.equal(peer.lang, code, pair + ': language')
      assert.deepEqual(peer.alternates, alternates, pair + ': hreflang cluster')
    }
  }
})

// Offline contracts for the schema.org shapes emitted by Publit's generators.
// Never dereference a context, a publisher, a map or an app-store URL.
function checkGraph(doc, url, lang) {
  const graph = doc.blocks.flatMap(raw => {
    const block = JSON.parse(raw)
    assert.equal(block['@context'], 'https://schema.org')
    assert(Array.isArray(block['@graph']) && block['@graph'].length, 'empty @graph')
    return block['@graph']
  })
  const main = graph.filter(n => ['WebPage', 'AboutPage', 'CollectionPage', 'TechArticle'].includes(n['@type']))
  assert.equal(main.length, 1, 'expected one page or article')
  assert.equal(main[0].url, url, 'JSON-LD URL must match the canonical')
  assert.equal(main[0].inLanguage?.toLowerCase(), lang)
  const ids = new Set()
  for (const node of graph) {
    const type = node['@type']
    assert.match(type, /^[A-Z]\w+$/)
    if (node['@id'] !== undefined) {
      assert(!ids.has(node['@id']), 'duplicate @id ' + node['@id'])
      ids.add(node['@id'])
    }
    if (node.inLanguage) assert.equal(node.inLanguage.toLowerCase(), lang, type + '.inLanguage')
  }
  if (main[0].breadcrumb) {
    assert.equal(main[0].breadcrumb['@id'], url + '#breadcrumb')
    assert(ids.has(url + '#breadcrumb'), 'missing breadcrumb')
  }

  function visit(node) {
    if (Array.isArray(node)) return node.forEach(visit)
    if (!node || typeof node !== 'object') return
    const type = node['@type']
    for (const key of ['@id', 'url', 'installUrl', 'downloadUrl']) {
      if (key in node) assert.equal(new URL(node[key]).protocol, 'https:', key)
    }
    if (!type) {
      assert.deepEqual(Object.keys(node), ['@id'], 'expected a typed node or an @id reference')
      return
    }
    if (type === 'FAQPage') {
      assert(Array.isArray(node.mainEntity) && node.mainEntity.length, 'empty FAQ')
      for (const q of node.mainEntity) {
        assert.equal(q['@type'], 'Question')
        assert(q.name.trim() && q.acceptedAnswer.text.trim(), 'empty question/answer')
        assert.equal(q.acceptedAnswer['@type'], 'Answer')
      }
    }
    if (type === 'BreadcrumbList' || type === 'ItemList') {
      const items = node.itemListElement
      assert(Array.isArray(items) && items.length, 'empty ' + type)
      items.forEach((item, index) => {
        assert.equal(item['@type'], 'ListItem')
        assert.equal(item.position, index + 1, type + '.position')
        assert(item.item || item.url, 'missing list entry')
        if (type === 'BreadcrumbList') {
          assert(item.name.trim() && catalog.has(item.item), 'invalid breadcrumb ' + item.item)
        }
      })
      if (type === 'BreadcrumbList') assert.equal(items.at(-1).item, url)
    }
    if (type === 'GeoCoordinates') {
      assert(Number.isFinite(node.latitude) && Math.abs(node.latitude) <= 90, 'latitude')
      assert(Number.isFinite(node.longitude) && Math.abs(node.longitude) <= 180, 'longitude')
    }
    if (type === 'Offer') {
      assert.match(node.priceCurrency, /^[A-Z]{3}$/)
      assert.match(String(node.price), /^\d+(\.\d+)?$/)
    }
    Object.values(node).forEach(visit)
  }
  visit(graph)
}

test('JSON-LD graphs, URLs, lists, coordinates, offers and FAQs', () => {
  for (const [url, doc] of catalog) {
    if (doc.noindex && !doc.blocks.length) continue
    try {
      checkGraph(doc, url, doc.lang)
    } catch (error) {
      throw new Error(url + ': ' + error.message, { cause: error })
    }
  }
})
