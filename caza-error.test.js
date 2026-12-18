import test from 'node:test'
import assert from 'node:assert/strict'
import { challenges } from './caza-el-error/challenges.js'
import { checkCorrection, simulate } from './caza-el-error/engine.js'
import { CAZA_ERROR } from './progress.js'
import { composeAccount, loadExtraProgress, loadSummary, publishStanding, saveExtraCompletion } from './account-store.js'
import { emptyProfile } from './cosmetics.js'
import { emptyWallet } from './rewards.js'
import { emptyTasks } from './tasks.js'

test('la ruta contiene diez retos y termina con dos retos PRO', () => {
  assert.equal(challenges.length, CAZA_ERROR.challenges)
  assert.deepEqual(challenges.map(puzzle => puzzle.pro ?? false), [
    false, false, false, false, false, false, false, false, true, true
  ])
})

for (const challenge of challenges) {
  test(challenge.title + ': el original falla y solo una corrección pasa todos los casos', () => {
    assert.equal(checkCorrection(challenge).passed, false)
    const solutions = []
    challenge.lines.forEach((line, index) => {
      line.options.forEach((_, option) => {
        const correction = { line: index, option }
        if (checkCorrection(challenge, correction).passed) solutions.push(correction)
      })
    })
    assert.equal(solutions.length, 1)
  })
}

test('la traza distingue salida incorrecta, ausencia de salida y bucle', () => {
  const challenge = challenges[4]
  const example = challenge.tests[2]
  assert.equal(simulate(challenge, example).status, 'wrong')
  assert.equal(simulate(challenge, example, { line: 5, option: 0 }).status, 'unfinished')
  const loop = simulate(challenge, example, { line: 2, option: 1 })
  assert.equal(loop.status, 'loop')
  assert.equal(loop.trace[2].line, 3)
  assert.equal(loop.trace[2].values.n, 6)
  assert.equal(example.input.n, 5)
})

test('vista previa y cuenta comparten el documento lógico y repetir no duplica el premio', async () => {
  const cache = new Map()
  const oldStore = globalThis.localStorage
  globalThis.localStorage = { getItem: key => cache.get(key), setItem: (key, value) => cache.set(key, value) }
  try {
    const preview = { preview: true }
    assert.deepEqual(await saveExtraCompletion(preview, CAZA_ERROR, 'l2'), {})
    assert.deepEqual(await saveExtraCompletion(preview, CAZA_ERROR, 'l1'), { l1: 1 })
    assert.deepEqual(await saveExtraCompletion(preview, CAZA_ERROR, 'l1'), { l1: 1 })
    assert.deepEqual(await loadExtraProgress(preview, CAZA_ERROR), { l1: 1 })
    const summary = await loadSummary(preview)
    assert.deepEqual(summary.extra, { stars: 1, xp: 20 })
    assert.equal(summary.levels.l1, 3)

    const ctx = {
      user: { uid: 'prueba' },
      session: {
        async saveBestLevel(user, id, key, score) {
          assert.deepEqual([user.uid, id, key, score], ['prueba', 'caza-error', 'l1', 1])
          return { l1: 1 }
        }
      }
    }
    assert.deepEqual(await saveExtraCompletion(ctx, CAZA_ERROR, 'l1'), { l1: 1 })
  } finally {
    globalThis.localStorage = oldStore
  }
})

test('la cuenta suma el extra en el balance y el ranking y mantiene las tareas ligadas a circuito', async () => {
  const documents = { circuito: { levels: { l1: 3 } }, 'caza-error': { levels: { l1: 1, l2: 1 } } }
  let rank
  const ctx = {
    user: {},
    session: { loadGame: async (_, id) => documents[id] },
    account: { publishRank: async entry => { rank = entry } }
  }
  const summary = await loadSummary(ctx)
  const model = composeAccount(summary, emptyTasks(), emptyWallet(), emptyProfile())
  assert.deepEqual(summary.levels, { l1: 3 })
  assert.deepEqual(summary.extra, { stars: 2, xp: 40 })
  assert.equal(model.view.availablePoints, 340)
  assert.equal(model.view.availableStars, 5)
  await publishStanding(ctx, model)
  assert.equal(rank.stars, 5)
})

test('si faltan las nuevas reglas, el progreso obligatorio sigue disponible', async () => {
  const summary = await loadSummary({
    user: {},
    session: { async loadGame(_, id) {
      if (id === CAZA_ERROR.id) throw Object.assign(new Error(), { code: 'permission-denied' })
      return { levels: { l1: 3 } }
    } }
  })
  assert.deepEqual(summary.extra, { stars: 0, xp: 0 })
  assert.deepEqual(summary.levels, { l1: 3 })
  assert.equal(summary.stars, 3)
  assert.equal(summary.xp, 300)
})
