import test from 'node:test'
import assert from 'node:assert/strict'
import { rankEntries, toPublicEntry } from './ranking.js'
import { rankRow } from './ranking/view.js'

test('ordena nivel y estrellas de mayor a menor, el tiempo de menor a mayor y el alias en español', () => {
  const entries = [
    { alias: 'ALU-BBBB', level: 2, stars: 8, sessionSeconds: 12 },
    { alias: 'ALU-ZZZZ', level: 2, stars: 8, sessionSeconds: 3 },
    { alias: 'ALU-ZZAA', level: 3, stars: 1, sessionSeconds: 17_999 },
    { alias: 'ALU-CCCC', level: 2, stars: 8, sessionSeconds: 3 },
    { alias: 'ALU-AAAA', level: 2, stars: 9, sessionSeconds: 900 },
    { alias: 'ALU-WWWW', level: 2, stars: 8, sessionSeconds: 0 }
  ]
  assert.deepEqual(rankEntries(entries).map(entry => entry.alias), [
    'ALU-ZZAA', 'ALU-AAAA', 'ALU-WWWW', ...['ALU-ZZZZ', 'ALU-CCCC'].sort((a, b) => a.localeCompare(b, 'es')), 'ALU-BBBB'
  ])
})

test('las filas antiguas empatan a cero y el contador histórico queda fuera del orden', () => {
  const entries = [
    { alias: 'ALU-CCCC', level: 3, stars: 9, accumulatedSeconds: 0, sessionSeconds: 20 },
    { alias: 'ALU-BBBB', level: 3, stars: 9, sessionSeconds: 0 },
    { alias: 'ALU-AAAA', level: 3, stars: 9, accumulatedSeconds: 83_000 }
  ]
  assert.equal(toPublicEntry(entries[2]).sessionSeconds, 0)
  assert.equal(toPublicEntry({ sessionSeconds: -100 }).sessionSeconds, 0)
  assert.equal(toPublicEntry({ sessionSeconds: Number.NaN }).sessionSeconds, 0)
  assert.equal(toPublicEntry({ sessionSeconds: 350_000_000 }).sessionSeconds, 315_360_000)
  assert.deepEqual(rankEntries(entries).map(entry => entry.alias), ['ALU-AAAA', 'ALU-BBBB', 'ALU-CCCC'])
})

test('la fila renderizada conserva puntuación y alias sin valores de tiempo ni atributos de sesión', () => {
  const formerDocument = globalThis.document
  globalThis.document = {
    createElement(tag) {
      return {
        tag, children: [],
        append(...nodes) { this.children.push(...nodes) }
      }
    }
  }
  try {
    const entry = toPublicEntry({ alias: 'ALU-AAAA', level: 4, stars: 12, sessionSeconds: 67123 })
    const ranked = rankEntries([entry])
    assert.equal(Object.hasOwn(ranked[0], 'sessionSeconds'), false)
    const expected = JSON.stringify(rankRow(ranked[0], 0))
    assert.equal(JSON.stringify(rankRow(entry, 0)), expected)
    assert.match(expected, /ALU-AAAA/)
    assert.match(expected, /Nivel 4/)
    assert.match(expected, /12 ★/)
    assert.doesNotMatch(expected, /67123|sessionSeconds|sessionClock|accumulatedSeconds/)
  } finally {
    globalThis.document = formerDocument
  }
})
