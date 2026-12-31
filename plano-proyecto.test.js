import test from 'node:test'
import assert from 'node:assert/strict'
import { createAccount, loadSummary, saveExtraCompletion } from './account-store.js'
import { aggregateTopics, PLANO_PROYECTO, TOPICS } from './progress.js'
import { availableHintPoints } from './rewards.js'
import { acceptsEvent, referenceDesign, reviewHint, simulateDesign } from './plano-del-proyecto/engine.js'
import { levels } from './plano-del-proyecto/levels.js'

for (const level of levels) {
  test(level.id + ' · ' + level.title + ' tiene un solo plano válido', () => {
    const design = referenceDesign(level)
    const result = simulateDesign(level, design)
    assert.equal(result.stars, 1)
    assert.deepEqual(result.review, [])
    assert.deepEqual(new Set(result.frames.at(-1).state.fired), new Set(level.cards.map(card => card.id)))
    assert.equal(simulateDesign(level, {}).stars, 0)
    // Cada tarjeta debe coincidir por separado. Cualquier otro plano difiere en al menos una tarjeta.
    for (const card of level.cards) {
      for (const object of level.objects) {
        for (const event of level.events.filter(key => acceptsEvent(object, key))) {
          for (const scope of card.variable ? ['global', 'local', ''] : [undefined]) {
            if (object.id === card.answer.object && event === card.answer.event && scope === card.answer.scope) continue
            const wrong = { ...design, [card.id]: { object: object.id, event, scope } }
            const result = simulateDesign(level, wrong)
            assert.equal(result.success, false)
            assert.deepEqual(result.review, [card.id])
          }
        }
      }
    }
  })
}

test('los retos de entrada aumentan de 3 a 7 tarjetas y reservan el alcance de variables para PRO', () => {
  const starter = levels.slice(0, 8)
  assert.deepEqual(starter.map(level => level.cards.length), [3, 3, 3, 4, 5, 5, 6, 7])
  assert(starter.every(level => !level.events.includes('clone') && level.cards.every(card => !card.variable)))
})

test('los avisos ayudan a revisar una asignación sin decir cuál es la respuesta', () => {
  const [starter] = levels[0].cards
  assert.match(reviewHint(starter), /Todavía no está colocada/)
  assert.match(reviewHint(starter, { object: 'otro', event: 'flag' }), /Mira quién/)
  const eventHint = reviewHint(starter, { object: 'cat', event: 'click' })
  assert.match(eventHint, /qué pasa justo antes/)
  assert.doesNotMatch(eventHint, /bandera/)
  const clone = levels.at(-1).cards.find(card => card.id === 'born')
  assert.match(reviewHint(clone, { ...clone.answer, scope: 'global' }), /cada copia guarda el suyo/)
})

test('la demo ejecuta el plano del alumno: si falta la bandera, el Gato no aparece ni saluda', () => {
  const level = levels[0]
  const design = referenceDesign(level)
  const success = simulateDesign(level, design)
  assert.equal(success.frames[0].state.actors.cat.visible, true)
  assert.equal(success.frames.at(-1).state.actors.cat.speech, '¡Hola!')
  design.start.event = 'click'
  const failed = simulateDesign(level, design)
  assert.equal(failed.frames[0].state.actors.cat.visible, false)
  assert.equal(failed.frames.at(-1).state.actors.cat.speech, undefined)
  assert.deepEqual(failed.review, ['start'])
})

test('la pelota puntúa al rebotar de verdad y la escena muestra qué objeto ejecutó la tarjeta', () => {
  const level = levels[3]
  const design = referenceDesign(level)
  const expected = simulateDesign(level, design)
  assert.equal(expected.frames.at(-1).state.shared.puntos, 1)
  design.credit.object = 'stage'
  assert.equal(simulateDesign(level, design).frames.at(-1).state.shared.puntos, 0)
  design.reset.object = 'paddle'
  const probe = simulateDesign(level, design)
  assert(probe.frames[0].state.actions.some(action => action.actor === 'Raqueta' && /marcador/.test(action.text)))
})

test('el semillero suma en una variable compartida y cada brote mantiene su edad', () => {
  const level = levels[8]
  const design = referenceDesign(level)
  const { state } = simulateDesign(level, design).frames.at(-1)
  assert.equal(state.shared.plantadas, 3)
  assert.deepEqual([1, 2, 3].map(i => state.actors['seed#' + i].local.edad), [1, 1, 0])
  design.birth.scope = 'global'
  const wrong = simulateDesign(level, design)
  assert.equal(wrong.frames.at(-1).state.shared.edad, 2)
  assert.equal(wrong.success, false)
})

test('el rescate prueba clones, mensajes y alcance: compartir la energía rompe el final', () => {
  const level = levels.at(-1)
  const design = referenceDesign(level)
  const { state } = simulateDesign(level, design).frames.at(-1)
  assert.equal(state.shared.rescatadas, 3)
  assert.equal(state.caption, 'Rescate completado')
  assert.deepEqual(state.messages, ['inicio', 'fin'])
  assert.deepEqual([1, 2, 3].map(i => state.actors['fly#' + i].visible), [false, false, false])
  design.born.scope = 'global'
  const wrongScope = simulateDesign(level, design)
  assert.equal(wrongScope.frames.at(-1).state.shared.rescatadas, 1)
  assert.equal(wrongScope.frames.at(-1).state.caption, 'Rescate en marcha')
  assert.deepEqual(wrongScope.review, ['born'])
  design.launch.event = 'msg:fin'
  const wrongEvent = simulateDesign(level, design)
  assert.equal(wrongEvent.frames.at(-1).state.actors['fly#1'], undefined)
})

const progress = count => ({ levels: Object.fromEntries(
  Array.from({ length: count }, (_, index) => ['l' + (index + 1), 1])
) })

test('Plano aporta 50 puntos por reto incluso si los tres juegos extra ya llegan al tope compartido', () => {
  assert.equal(PLANO_PROYECTO.challenges, levels.length)
  assert.equal(PLANO_PROYECTO.maxStars, 10)
  assert.equal(PLANO_PROYECTO.preview, 'plano-proyecto')
  assert.equal(PLANO_PROYECTO.extra, true)
  const baseline = { 'caza-error': progress(10), 'salida-libre': progress(15) }
  for (const count of [1, 2, 10]) {
    const summary = aggregateTopics(TOPICS, { ...baseline, 'plano-proyecto': progress(count) })
    assert.deepEqual(summary.extra, { stars: 10, xp: 200 })
    assert.equal(summary.hintPoints, 1250 + 50 * count)
    assert.equal(summary.games.find(game => game.id === PLANO_PROYECTO.id).stars, count)
  }
  assert.deepEqual(aggregateTopics(TOPICS, { 'plano-proyecto': progress(10) }).extra, { stars: 10, xp: 200 })
  assert.equal(aggregateTopics(TOPICS, { 'plano-proyecto': { levels: { l1: 1, l2: 2, l3: 1 } } }).hintPoints, 50)
})

test('el guardado secuencial no duplica premios y una pista pagada conserva la estrella', async () => {
  const old = globalThis.localStorage
  const storage = new Map()
  globalThis.localStorage = { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) }
  try {
    const ctx = { preview: true }
    const account = createAccount(ctx)
    await account.load()
    assert.deepEqual(await saveExtraCompletion(ctx, PLANO_PROYECTO, 'l2'), {})
    await saveExtraCompletion(ctx, PLANO_PROYECTO, 'l1')
    await saveExtraCompletion(ctx, PLANO_PROYECTO, 'l1')
    assert.equal((await loadSummary(ctx)).hintPoints, 50)
    await saveExtraCompletion(ctx, PLANO_PROYECTO, 'l2')
    const summary = await loadSummary(ctx)
    const voucher = await account.buyHint(summary.hintPoints)
    assert.equal(voucher.wallet.consumables.hint, 1)
    const used = await account.useHint(summary.hintPoints)
    assert.equal(used.ok, true)
    assert.equal(used.wallet.consumables.hint, 0)
    assert.equal(availableHintPoints(summary.hintPoints, used.wallet), 0)
    assert.equal(simulateDesign(levels[2], referenceDesign(levels[2])).stars, 1)
    await saveExtraCompletion(ctx, PLANO_PROYECTO, 'l3')
    await saveExtraCompletion(ctx, PLANO_PROYECTO, 'l4')
    const next = await loadSummary(ctx)
    const direct = await account.useHint(next.hintPoints)
    assert.equal(direct.ok, true)
    assert.equal(direct.wallet.spentHintPoints, 200)
    assert.equal(next.topicLevels[PLANO_PROYECTO.id].l3, 1)
  } finally {
    globalThis.localStorage = old
  }
})
