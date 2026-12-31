import test from 'node:test'
import assert from 'node:assert/strict'
import { quotes } from '../src/data/quotes.ts'
import { readLibrary, visibleQuotes, customQuote } from '../src/lib/quoteLibrary.ts'

test('19 distinct poems, including ten Hyakunin Isshu selections', () => {
  assert.equal(new Set(quotes.map(q => q.id)).size, 19)
  assert.equal(quotes.filter(q => q.source?.includes('小倉百人一首')).length, 10)
})

test('removed defaults and plain custom text survive restart, even with an empty deck', () => {
  const hidden = quotes.map(q => q.id)
  const entry = customQuote('  靜坐  ', '  ')
  const state = readLibrary(JSON.stringify({ version: 1, hidden, custom: [{ ...entry, sourceUrl: 'https://example.org' }, entry] }))
  assert.deepEqual(visibleQuotes(state), [entry])
  assert.equal(entry.text, '靜坐')
  assert.deepEqual(visibleQuotes({ ...state, custom: [] }), [])
  assert.equal(visibleQuotes({ ...state, hidden: [] }).length, 20)
})

test('ignore corrupt data, reserved IDs, blank or oversized entries', () => {
  for (const raw of ['{', 'null', '{"version":2}', '{"version":1,"custom":{}}']) {
    assert.deepEqual(visibleQuotes(readLibrary(raw)), quotes)
  }
  const valid = customQuote('測試', '作者')
  const custom = [null, { ...valid, id: quotes[0].id }, { ...valid, text: ' ' }, { ...valid, text: '字'.repeat(81) }]
  assert.deepEqual(visibleQuotes(readLibrary(JSON.stringify({ version: 1, custom, hidden: ['unknown'] }))), quotes)
})
