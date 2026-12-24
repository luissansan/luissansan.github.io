import test from 'node:test'
import assert from 'node:assert/strict'
import { composeAccount, createAccount, loadSummary, loadTopicProgress, saveTopicScore } from './account-store.js'
import { BLOQUES_ESCENA, TOPICS, aggregateTopics } from './progress.js'
import { emptyTasks, taskSnapshot } from './tasks.js'
import { emptyProfile } from './cosmetics.js'
import { availableHintPoints, emptyWallet } from './rewards.js'
import { createExecution, emptyProgram, LIMITS, runProgram, starsFor } from './bloques-en-escena/engine.js'
import { levels } from './bloques-en-escena/levels.js'

const move = steps => ({ op: 'move', steps })
const point = direction => ({ op: 'point', direction })
const turn = value => ({ op: 'turn', turn: value })
const repeat = (times, ...body) => ({ op: 'repeat', times, body })
const variable = (op, name, value) => ({ op, name, value })
const gate = { op: 'open' }
const send = message => ({ op: 'send', message })
const check = (name, value, ...body) => ({ op: 'if', test: 'equals', name, value, body })

const solutions = [
  [[{ op: 'go', x: 120, y: 60 }]],
  [[point(90), move(300)]],
  [[repeat(2, move(60), turn(-90), move(60), turn(90))]],
  [[repeat(4, move(120), turn(-90))]],
  [[move(60), { op: 'if', test: 'wall', body: [point(0), move(60)] }, point(90), move(240)]],
  [[{
    op: 'until', test: 'goal',
    body: [{ op: 'ifElse', test: 'trap', body: [point(0), move(60), point(90)], otherwise: [move(60)] }]
  }]],
  [[variable('set', 'pasos', 60), repeat(3, { op: 'moveVar', name: 'pasos' }, variable('add', 'pasos', 60))]],
  [[repeat(3, move(60), variable('add', 'llaves', 1)), check('llaves', 3, gate), move(180)]],
  [
    [move(180), variable('set', 'energia', 1), send('listo')],
    [check('energia', 1, gate, move(360))]
  ],
  [
    [repeat(3, move(60), variable('add', 'llaves', 1)), send('listo')],
    [move(120)],
    [check('llaves', 3, gate, move(360), variable('set', 'relevo', 1), send('relevo'))]
  ]
]

function program(level, scripts) {
  return level.scripts.map((spec, index) => ({ ...spec, blocks: scripts[index] }))
}

for (const [index, level] of levels.entries()) {
  test(level.id + ' · ' + level.title + ' tiene solución en el óptimo y rechaza el programa vacío', () => {
    const optimal = runProgram(level, program(level, solutions[index]))
    assert.equal(optimal.success, true, optimal.error)
    assert.equal(optimal.count, level.optimal)
    assert.equal(optimal.stars, 3)
    const empty = runProgram(level, emptyProgram(level))
    assert.equal(empty.stars, 0)
    const incorrect = runProgram(level, program(level, solutions[index].map((blocks, script) => script ? blocks : blocks.slice(1))))
    assert.equal(incorrect.success, false, 'Quitar el primer bloque debe impedir el objetivo')
  })
}

test('la escala premia el objetivo, los bloques y los intentos sin registrar pistas', () => {
  assert.deepEqual([4, 5, 6, 7, 8].map(count => starsFor(true, count, 5)), [3, 3, 2, 2, 1])
  assert.equal(starsFor(true, 5, 5, 1), 2)
  assert.equal(starsFor(true, 8, 5, 1), 1)
  assert.equal(starsFor(false, 5, 5), 0)
  const level = levels[0]
  assert.equal(runProgram(level, program(level, solutions[0]), { usedHint: true, advancedHint: true }).stars, 3)
  assert.equal(runProgram(level, program(level, solutions[0]), { failures: 1 }).stars, 2)
})

test('detiene bucles que no cambian el estado y cadenas cíclicas de mensajes', () => {
  const level = levels[5]
  const run = runProgram(level, program(level, [[{ op: 'until', test: 'goal', body: [] }]]))
  assert.equal(run.stars, 0)
  assert.match(run.error, /bucle infinito/)
  assert(run.state.step <= LIMITS.steps + 1)

  const relay = levels.at(-1)
  const cyclic = program(relay, [[send('listo')], [send('listo')], [send('relevo')]])
  assert.match(runProgram(relay, cyclic).error, /bucle infinito/)
})

test('detecta paredes y trampas cruzadas incluso en un desplazamiento largo', () => {
  assert.match(runProgram(levels[4], program(levels[4], [[move(300)]])).error, /muro/)
  assert.match(runProgram(levels[5], program(levels[5], [[move(300)]])).error, /trampa/)
  assert.match(runProgram(levels[1], program(levels[1], [[point(90), move(480)]])).error, /salió del escenario/)
  assert.match(runProgram(levels[0], program(levels[0], [[{ op: 'go', x: 300, y: 0 }]])).error, /inválido/)
  assert.match(runProgram(levels[7], program(levels[7], [[gate]])).error, /compuerta sigue cerrada/)
})

test('contar fichas y calcular los avances exige utilizar la variable durante el recorrido', () => {
  const growing = levels[6]
  assert.match(runProgram(growing, program(growing, [[move(360), variable('set', 'pasos', 240)]])).error, /Usa la variable/)
  const keys = levels[7]
  const allAtOnce = [[move(180), variable('set', 'llaves', 3), check('llaves', 3, gate), move(180)]]
  assert.match(runProgram(keys, program(keys, allAtOnce)).error, /después de recoger cada ficha/)
})

test('una ejecución avanza por bloques y el relevo exige escuchar y llegar antes de enviar', () => {
  const level = levels.at(-1)
  const wrongMessage = program(level, structuredClone(solutions.at(-1)))
  wrongMessage[2].message = 'relevo'
  assert.equal(runProgram(level, wrongMessage).success, false)

  const earlySend = program(level, structuredClone(solutions.at(-1)))
  const body = earlySend[2].blocks[0].body
  body.push(body.splice(1, 1)[0])
  assert.match(runProgram(level, earlySend).error, /desde qué casilla/)

  const vm = createExecution(level, program(level, structuredClone(solutions.at(-1))))
  assert.equal(vm.state.step, 0)
  vm.tick()
  assert.equal(vm.state.current.actor, 'a')
  assert.equal(vm.state.current.block.op, 'repeat')
  assert.equal(vm.result, undefined)
  while (!vm.result) vm.tick()
  assert.deepEqual(vm.state.messages.map(log => [log.actor, log.message]), [['a', 'listo'], ['b', 'relevo']])
  assert.equal(vm.state.actors.a.motionMessage, 'relevo')
  assert.equal(vm.result.stars, 3)
})

const allMarks = (count, stars) => ({ levels: Object.fromEntries(
  Array.from({ length: count }, (_, index) => ['l' + (index + 1), stars])
) })

test('el tema aporta hasta 30 estrellas y 3.000 XP fuera del tope y sin crear puntos de pista', async () => {
  const documentos = {
    circuito: allMarks(15, 3), 'caza-error': allMarks(10, 1), 'salida-libre': allMarks(15, 1)
  }
  const baseline = aggregateTopics(TOPICS, documentos)
  const summary = await loadSummary({ user: {}, session: {
    async loadGame(_, id) { return id === 'bloques-escena' ? allMarks(10, 3) : documentos[id] }
  } })
  const newTheme = summary.games.find(topic => topic.id === 'bloques-escena')
  assert.equal(newTheme.extra, false)
  assert.equal(newTheme.stars, 30)
  assert.equal(newTheme.xp, 3000)
  assert.equal(summary.stars, baseline.stars + 30)
  assert.equal(summary.xp, baseline.xp + 3000)
  assert.deepEqual(summary.extra, { stars: 10, xp: 200 })
  assert.equal(summary.hintPoints, baseline.hintPoints)
  assert.deepEqual(summary.levels, documentos.circuito.levels)
  assert.equal(composeAccount(summary, emptyTasks(), emptyWallet(), emptyProfile()).view.availablePoints, 7700)
  const onlyNew = await loadSummary({ user: {}, session: { async loadGame(_, id) {
    return id === 'bloques-escena' ? allMarks(10, 3) : {}
  } } })
  assert.deepEqual(taskSnapshot(emptyTasks(), onlyNew.levels), taskSnapshot(emptyTasks(), {}))
})

test('el progreso local guarda mejoras en orden y usar un comodín o canjear 100 no cambia la nota', async () => {
  const old = globalThis.localStorage
  const storage = new Map()
  globalThis.localStorage = { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) }
  try {
    const ctx = { preview: true }
    const key = BLOQUES_ESCENA.id
    assert.deepEqual(await saveTopicScore(ctx, BLOQUES_ESCENA, 'l2', 3), {})
    await saveTopicScore(ctx, BLOQUES_ESCENA, 'l1', 1)
    await saveTopicScore(ctx, BLOQUES_ESCENA, 'l1', 2)
    await saveTopicScore(ctx, BLOQUES_ESCENA, 'l1', 1)
    assert.deepEqual(await loadTopicProgress(ctx, BLOQUES_ESCENA), { l1: 2 })
    assert.deepEqual((await loadSummary(ctx)).topicLevels[key], { l1: 2 })
    const account = createAccount(ctx)
    await account.load()
    const purchased = await account.buyHint(200)
    assert.equal(purchased.ok, true)
    assert.equal(purchased.wallet.consumables.hint, 1)
    const withVoucher = await account.useHint(200)
    assert.equal(withVoucher.wallet.consumables.hint, 0)
    assert.equal(availableHintPoints(200, withVoucher.wallet), 100)
    const direct = await account.useHint(200)
    assert.equal(direct.ok, true)
    assert.equal(availableHintPoints(200, direct.wallet), 0)
    assert.equal(runProgram(levels[0], program(levels[0], solutions[0]), { usedHint: direct.ok }).stars, 3)
  } finally {
    globalThis.localStorage = old
  }
})
