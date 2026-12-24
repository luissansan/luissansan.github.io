import assert from 'node:assert/strict'
import test from 'node:test'
import { normalizeProgress as engineNormalize } from './diagramas-de-flujo/engine.js'
import {
  LEVEL_STAR_STEP, LEVEL_XP_STEP, TOPICS, aggregateTopics, formatLevelGap, formatTopicScore,
  levelProgress, normalizeProgress, studentLevel, summarizeTopic
} from './progress.js'
import { LOCAL_PANEL_PROGRESS } from './preview.js'

test('0 estrellas y 0 XP es el nivel 1', () => {
  assert.equal(studentLevel(0, 0), 1)
  const progress = levelProgress(0, 0)
  assert.equal(progress.xpMissing, LEVEL_XP_STEP)
  assert.equal(progress.starsMissing, LEVEL_STAR_STEP)
  assert.equal(progress.ratio, 0)
  assert.equal(formatLevelGap(progress), 'Faltan 500 XP y 5 ★ para el nivel 2')
})

test('5 estrellas y 500 XP alcanzan el nivel 2', () => {
  assert.equal(studentLevel(500, 5), 2)
  const progress = levelProgress(500, 5)
  assert.equal(progress.xpMissing, 500)
  assert.equal(progress.starsMissing, 5)
  assert.equal(progress.ratio, 0)
  assert.equal(formatLevelGap(progress), 'Faltan 500 XP y 5 ★ para el nivel 3')
})

test('mucha XP con pocas estrellas no sube de nivel', () => {
  assert.equal(studentLevel(3000, 4), 1)
  const progress = levelProgress(2500, 4)
  assert.equal(progress.level, 1)
  assert.equal(progress.xpMissing, 0)
  assert.equal(progress.starsMissing, 1)
  assert.equal(progress.ratio, 0.8)
  assert.equal(formatLevelGap(progress), 'Falta 1 ★ para el nivel 2')
})

test('muchas estrellas con poca XP no suben de nivel', () => {
  assert.equal(studentLevel(400, 30), 1)
  const progress = levelProgress(499, 20)
  assert.equal(progress.level, 1)
  assert.equal(progress.xpMissing, 1)
  assert.equal(progress.starsMissing, 0)
  assert.equal(formatLevelGap(progress), 'Falta 1 XP para el nivel 2')
})

test('30 estrellas y 3000 XP alcanzan el nivel 7', () => {
  assert.equal(studentLevel(3000, 30), 7)
  const progress = levelProgress(3000, 30)
  assert.equal(progress.next, 8)
  assert.equal(progress.xpMissing, 500)
  assert.equal(progress.starsMissing, 5)
  assert.equal(progress.ratio, 0)
  assert.equal(formatLevelGap(progress), 'Faltan 500 XP y 5 ★ para el nivel 8')
})

test('el nivel usa el requisito que va más atrasado', () => {
  assert.equal(studentLevel(1000, 9), 2)
  assert.equal(studentLevel(1499, 15), 3)
  assert.equal(studentLevel(1500, 15), 4)
  const partial = levelProgress(200, 2)
  assert.equal(partial.level, 1)
  assert.equal(partial.ratio, 0.4)
})

test('valores raros cuentan como cero y la curva se puede ajustar', () => {
  assert.equal(studentLevel(-10, Number.NaN), 1)
  assert.equal(studentLevel('1000', '10', { xpStep: 1000, starStep: 10 }), 2)
  assert.equal(studentLevel(999, 10, { xpStep: 1000, starStep: 10 }), 1)
})

test('circuito suma estrellas seguidas y convierte cada una en 100 XP', () => {
  const game = summarizeTopic(TOPICS[0], { levels: { l1: 3, l2: 2, l4: 3 } })
  assert.equal(normalizeProgress, engineNormalize)
  assert.deepEqual(normalizeProgress({ l1: 3, l2: 2, l4: 3 }), { l1: 3, l2: 2 })
  assert.equal(game.completed, 2)
  assert.equal(game.stars, 5)
  assert.equal(game.xp, 500)
  assert.equal(formatTopicScore(game), '2/15 retos · ★ 5/45')
})

test('la vista local del panel queda en nivel 3, a falta de 100 XP y 1 estrella', () => {
  const summary = aggregateTopics(TOPICS, LOCAL_PANEL_PROGRESS)
  assert.equal(summary.stars, 14)
  assert.equal(summary.xp, 1400)
  assert.equal(summary.level.level, 3)
  assert.equal(summary.level.ratio, 0.8)
  assert.equal(formatLevelGap(summary.level), 'Faltan 100 XP y 1 ★ para el nivel 4')
  assert.equal(formatTopicScore(summary.games[0]), '7/15 retos · ★ 14/45')
  assert.equal(summary.games[0].href, '/diagramas-de-flujo/')
})

test('el panel conserva el progreso anterior y cuenta los cinco niveles de construcción', () => {
  const firstTen = Object.fromEntries(Array.from({ length: 10 }, (_, index) => ['l' + (index + 1), 3]))
  const previous = summarizeTopic(TOPICS[0], { levels: firstTen })
  assert.equal(formatTopicScore(previous), '10/15 retos · ★ 30/45')
  const allLevels = { ...firstTen, l11: 3, l12: 3, l13: 3, l14: 3, l15: 3, l16: 3 }
  const complete = summarizeTopic(TOPICS[0], { levels: allLevels })
  assert.equal(formatTopicScore(complete), '15/15 retos · ★ 45/45')
  assert.equal(complete.xp, 4500)
  assert.deepEqual(normalizeProgress({ ...firstTen, l12: 3 }), firstTen)
})

test('un tema futuro puede otorgar XP distinta de las estrellas', () => {
  const future = {
    id: 'logica',
    title: 'Lógica',
    description: 'Puertas y tablas de verdad.',
    href: '/logica/',
    challenges: 8,
    maxStars: 24,
    xpPerStar: 100,
    xpFrom: 'field'
  }
  const summary = aggregateTopics([future], {
    logica: { levels: { l1: 3, l2: 3, l3: 3, l4: 1 }, xp: 900 }
  })
  assert.equal(summary.stars, 10)
  assert.equal(summary.xp, 900)
  assert.equal(summary.level.level, 2)
  assert.equal(summarizeTopic(future, { levels: { l1: 3 }, xp: 5000 }).xp, 5000)
  assert.equal(studentLevel(5000, 3), 1)
})

test('todos los juegos extra comparten el tope de 10 estrellas y 200 XP', () => {
  const circuito = TOPICS.find(topic => topic.id === 'circuito')
  const caza = TOPICS.find(topic => topic.id === 'caza-error')
  const further = { ...caza, id: 'otro-extra', xpFrom: 'field' }
  const full = (length, stars) => Object.fromEntries(Array.from({ length }, (_, i) => ['l' + (i + 1), stars]))
  const documents = {
    circuito: { levels: full(15, 3) },
    [caza.id]: { levels: full(10, 1) },
    [further.id]: { levels: full(10, 1), xp: 5000 }
  }
  const baseline = aggregateTopics([circuito], documents)
  const summary = aggregateTopics([circuito, caza, further], documents)
  assert.deepEqual(summary.games[0], baseline.games[0])
  assert.equal(baseline.stars, 45)
  assert.equal(baseline.xp, 4500)
  assert.deepEqual(summary.extra, { stars: 10, xp: 200 })
  assert.equal(summary.stars, 55)
  assert.equal(summary.xp, 4700)
})

test('Caza el error solo cuenta estrellas unitarias consecutivas hasta l10', () => {
  const caza = TOPICS.find(topic => topic.id === 'caza-error')
  const data = { levels: { l1: 1, l2: 2, l3: 1 }, xp: 10000 }
  const summary = summarizeTopic(caza, data)
  assert.equal(summary.completed, 1)
  assert.equal(summary.stars, 1)
  assert.equal(summary.xp, 20)
})
