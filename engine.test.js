import test from 'node:test'
import assert from 'node:assert/strict'
import { levels } from './diagramas-de-flujo/levels.js'
import { checkAnswer, scoreFor, simulate } from './diagramas-de-flujo/engine.js'

const level = levels[14]
const required = ['start', ...new Set(Object.values(level.edges))]
const placed = Object.fromEntries(required.map(id => [id, {}]))

test('las dos pistas de cada nivel mantienen las estrellas del intento', () => {
  for (const challenge of levels) {
    assert.ok(challenge.hint && challenge.extraHint)
    assert.notEqual(challenge.hint, challenge.extraHint)
  }
  assert.equal(scoreFor(0), 3)
  assert.equal(scoreFor(0, true), 3)
  assert.equal(scoreFor(1, true), 2)
  assert.equal(scoreFor(4, true), 1)
})

test('nivel 15: la solución correcta se acepta y pasa las tres pruebas', () => {
  assert.equal(checkAnswer(level, level.edges, placed), '')
  for (const sample of level.samples) {
    const run = simulate(level, level.edges, structuredClone(sample.input))
    assert.equal(run.status, 'finished')
    assert.deepEqual(run.output, sample.output)
  }
})

test('nivel 15: probar un diagrama que evalúa una solicitud sin leerla no lanza excepción', () => {
  const edges = { ...level.edges, start: 'card' }
  for (const sample of level.samples) {
    const run = simulate(level, edges, structuredClone(sample.input))
    assert.equal(run.status, 'invalid')
    assert.equal(run.port, 'card')
  }
  assert.notEqual(checkAnswer(level, edges, placed), '')
})

test('nivel 15: agotar las solicitudes detiene la prueba en el bloque que necesita el dato', () => {
  for (const id of ['card', 'quota', 'inclusive']) {
    const edges = { start: 'init', init: 'read', read: id, [id + ':yes']: 'read', [id + ':no']: 'read' }
    const run = simulate(level, edges, { solicitudes: [[true, 1]] })
    assert.equal(run.status, 'invalid')
    assert.equal(run.port, id)
    assert.deepEqual(run.visited, ['start', 'init', 'read', id, 'read', id])
  }
})
