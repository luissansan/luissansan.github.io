import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import {
  AVATARS, buyCosmetic, COSMETICS, emptyProfile, LEGACY_AVATARS, avatarMarkup, normalizeProfile, resolveAvatarId
} from './cosmetics.js'
import { GUIDE_PATTERNS } from './guide-pro.js'
import {
  FIRST_CHALLENGE, LEVEL_XP_STEP, POINTS_PER_STAR, TOPICS, aggregateTopics, pointsForScore,
  pointsFromLevels, studentLevel
} from './progress.js'
import { LOCAL_PANEL_PROGRESS } from './preview.js'
import {
  MAX_ACCUMULATED_SECONDS, MAX_SEGMENT_SECONDS, nextPresence
} from './presence.js'
import { PUBLIC_FIELDS, SAMPLE_CLASS, anonymousAlias, rankEntries, toPublicEntry } from './ranking.js'
import { normalizeDisplayName } from './display-name.js'
import {
  EVALUATION_PERIOD, GRADE_BOOST, TITLE_IDS, UNIQUE_IDS, accountStanding, availablePoints,
  consumeConsumable, emptyWallet, equipTitle, ownsGuide, redeemReward, rewardById
} from './rewards.js'
import { TASK_IDS, claimTask, emptyTasks, taskBonus, taskSnapshot } from './tasks.js'

const rules = readFileSync(new URL('./firestore.rules', import.meta.url), 'utf8')
const now = '2026-12-13T09:00:00.000Z'

function context(xp, stars, completed) {
  return { xp, stars, completed, now }
}

test('el reto 1 otorga 100 pts por estrella y 300 como máximo', () => {
  assert.equal(FIRST_CHALLENGE.id, 'l1')
  assert.equal(FIRST_CHALLENGE.title, 'Enciende la consola')
  assert.equal(FIRST_CHALLENGE.pointsPerStar, POINTS_PER_STAR)
  assert.equal(FIRST_CHALLENGE.maxPoints, 300)
  assert.equal(pointsForScore(1), 100)
  assert.equal(pointsForScore(2), 200)
  assert.equal(pointsForScore(3), 300)
  assert.equal(pointsForScore(0), 0)
  assert.equal(pointsFromLevels({ l1: 3 }), 300)
  assert.equal(pointsFromLevels({ l1: 1 }), 100)
})

test('la escala de los quince retos sigue siendo estrellas × 100', () => {
  const perfect = {}
  for (let level = 1; level <= 15; level += 1) perfect['l' + level] = 3
  assert.equal(pointsFromLevels(perfect), 4500)
  assert.equal(pointsFromLevels({ l1: 3, l2: 2, l4: 3 }), 500)
  const summary = aggregateTopics(TOPICS, { circuito: { levels: perfect } })
  assert.equal(summary.xp, 4500)
  assert.equal(summary.stars, 45)
  assert.equal(summary.xp, pointsFromLevels(perfect))
  assert.equal(summary.level.level, 10)
  assert.equal(summary.games[0].challenges, 15)
  assert.equal(summary.games[0].maxStars, 45)
})

test('el saldo disponible resta lo gastado y no toca la XP', () => {
  const wallet = { ...emptyWallet(), spentPoints: 450 }
  assert.equal(availablePoints(1400, wallet), 950)
  assert.equal(availablePoints(100, wallet), 0)
})

test('canjear título, insignia, comodín y guía no baja nivel ni estrellas', () => {
  const summary = aggregateTopics(TOPICS, LOCAL_PANEL_PROGRESS)
  assert.equal(summary.xp, 1400)
  assert.equal(summary.stars, 14)
  assert.equal(summary.level.level, 3)
  let wallet = emptyWallet()
  const standingBefore = accountStanding({ gameXp: summary.xp, gameStars: summary.stars })
  for (const id of ['aprendiz', 'pionero', 'pista', 'guia-pro']) {
    const reward = rewardById(id)
    const outcome = redeemReward(wallet, id, { ...context(summary.xp, summary.stars, summary.games[0].completed), hintPoints: 100 })
    assert.equal(outcome.ok, true, id)
    assert.equal(outcome.wallet.spentPoints, wallet.spentPoints + (id === 'pista' ? 0 : reward.cost))
    wallet = outcome.wallet
  }
  const standingAfter = accountStanding({
    gameXp: summary.xp,
    gameStars: summary.stars,
    spentPoints: wallet.spentPoints
  })
  assert.equal(standingAfter.xp, standingBefore.xp)
  assert.equal(standingAfter.stars, standingBefore.stars)
  assert.equal(standingAfter.level.level, standingBefore.level.level)
  assert.equal(standingAfter.level.level, studentLevel(summary.xp, summary.stars))
  assert.equal(standingAfter.availablePoints, 1400 - 300 - 200 - 500)
  assert.equal(wallet.owned.includes('aprendiz'), true)
  assert.equal(wallet.owned.includes('pionero'), true)
  assert.equal(ownsGuide(wallet), true)
  assert.equal(wallet.consumables.hint, 1)
  assert.equal(wallet.equippedTitle, '')
})

test('no se canjea sin saldo ni se duplica una recompensa única', () => {
  const poor = redeemReward(emptyWallet(), 'pionero', context(100, 1, 1))
  assert.equal(poor.ok, false)
  assert.equal(poor.error, 'saldo')
  assert.equal(poor.wallet.spentPoints, 0)
  const first = redeemReward(emptyWallet(), 'aprendiz', context(1400, 14, 7))
  const again = redeemReward(first.wallet, 'aprendiz', context(1400, 14, 7))
  assert.equal(again.ok, false)
  assert.equal(again.error, 'ya-canjeada')
  assert.equal(again.wallet.spentPoints, first.wallet.spentPoints)
  assert.equal(again.wallet.owned.length, 1)
})

test('equipar y quitar un título no devuelve puntos', () => {
  const bought = redeemReward(emptyWallet(), 'aprendiz', context(1400, 14, 7)).wallet
  const equipped = equipTitle(bought, 'aprendiz')
  assert.equal(equipped.ok, true)
  assert.equal(equipped.wallet.equippedTitle, 'aprendiz')
  assert.equal(equipped.wallet.spentPoints, bought.spentPoints)
  const removed = equipTitle(equipped.wallet, '')
  assert.equal(removed.wallet.equippedTitle, '')
  assert.equal(removed.wallet.spentPoints, bought.spentPoints)
  assert.equal(equipTitle(bought, 'maestro').ok, false)
  assert.equal(equipTitle(emptyWallet(), 'aprendiz').error, 'no-tuyo')
})

test('el comodín y el escudo se consumen sin bajar la XP ni el nivel', () => {
  let wallet = emptyWallet()
  wallet = redeemReward(wallet, 'pista', { ...context(1400, 14, 7), hintPoints: 100 }).wallet
  wallet = redeemReward(wallet, 'escudo', context(1400, 14, 7)).wallet
  const spent = wallet.spentPoints
  const hint = consumeConsumable(wallet, 'hint')
  assert.equal(hint.ok, true)
  assert.equal(hint.wallet.consumables.hint, 0)
  assert.equal(hint.wallet.spentPoints, spent)
  const shield = consumeConsumable(hint.wallet, 'shield')
  assert.equal(shield.ok, true)
  assert.equal(shield.wallet.consumables.shield, 0)
  assert.equal(consumeConsumable(shield.wallet, 'hint').error, 'agotado')
  const standing = accountStanding({ gameXp: 1400, gameStars: 14, spentPoints: shield.wallet.spentPoints })
  assert.equal(standing.xp, 1400)
  assert.equal(standing.stars, 14)
  assert.equal(standing.level.level, 3)
  assert.equal(standing.level.xpMissing, LEVEL_XP_STEP - 400)
})

test('el +0,5 exige saldo, nivel, retos y un solo canje por evaluación', () => {
  assert.equal(GRADE_BOOST.cost, 20000)
  assert.equal(GRADE_BOOST.minLevel, 4)
  assert.equal(GRADE_BOOST.minChallenges, 6)
  assert.equal(GRADE_BOOST.maxPerEvaluation, 1)
  const ready = context(20200, 20, 8)
  assert.equal(studentLevel(20200, 20), 5)
  const first = redeemReward({ ...emptyWallet(), spentPoints: 200 }, 'nota-esfuerzo', ready)
  assert.equal(first.ok, true)
  assert.equal(first.wallet.spentPoints, 20200)
  assert.equal(first.wallet.owned.includes('nota-esfuerzo'), false)
  assert.deepEqual(first.claim, {
    evaluation: EVALUATION_PERIOD.id,
    cost: 20000,
    redeemedAt: now,
    status: 'pendiente'
  })
  const standing = accountStanding({ gameXp: 20200, gameStars: 20, spentPoints: first.wallet.spentPoints })
  assert.equal(standing.xp, 20200)
  assert.equal(standing.stars, 20)
  assert.equal(standing.level.level, 5)
  assert.equal(standing.availablePoints, 0)
  assert.equal(redeemReward(first.wallet, 'nota-esfuerzo', ready).error, 'tope-evaluacion')
  assert.equal(redeemReward(emptyWallet(), 'nota-esfuerzo', context(20000, 10, 8)).error, 'nivel')
  assert.equal(redeemReward(emptyWallet(), 'nota-esfuerzo', context(19999, 20, 8)).error, 'saldo')
  assert.equal(redeemReward(emptyWallet(), 'nota-esfuerzo', context(20000, 20, 5)).error, 'retos')
  const previousTerm = {
    ...emptyWallet(),
    claims: [{ evaluation: '2025-3', cost: 2000, redeemedAt: now, status: 'pendiente' }]
  }
  const nextClaim = redeemReward(previousTerm, 'nota-esfuerzo', ready)
  assert.equal(nextClaim.ok, true)
  assert.deepEqual(nextClaim.wallet.claims.map(claim => claim.cost), [2000, 20000])
})

test('una tarea o un reto no se reclaman dos veces y suman solo una vez', () => {
  const levels = LOCAL_PANEL_PROGRESS.circuito.levels
  assert.equal(claimTask(emptyTasks(), 'circuito-completo', levels).error, 'pendiente')
  const first = claimTask(emptyTasks(), 'supera-reto-1', levels)
  assert.equal(first.ok, true)
  assert.equal(first.grant.xp, 50)
  assert.equal(claimTask(first.state, 'supera-reto-1', levels).error, 'ya-reclamada')
  const manual = claimTask(first.state, 'centinela', levels)
  assert.equal(manual.ok, true)
  assert.equal(manual.grant.stars, 1)
  const bonus = taskBonus(manual.state)
  assert.deepEqual(bonus, { xp: 50, stars: 1 })
  assert.deepEqual(taskBonus(manual.state), bonus)
  const standing = accountStanding({
    gameXp: 1400,
    gameStars: 14,
    taskXp: bonus.xp,
    taskStars: bonus.stars,
    spentPoints: 300,
    spentStars: 6
  })
  assert.equal(standing.xp, 1450)
  assert.equal(standing.stars, 15)
  assert.equal(standing.level.level, studentLevel(1450, 15))
  assert.equal(standing.availablePoints, 1150)
  assert.equal(standing.availableStars, 9)
  assert.equal(taskSnapshot(manual.state, levels).claimed, 2)
})

test('gastar estrellas del perfil no baja las estrellas totales ni el nivel', () => {
  const before = accountStanding({ gameXp: 1400, gameStars: 14 })
  let profile = emptyProfile()
  const avatar = buyCosmetic(profile, 'gafas', before.stars)
  assert.equal(avatar.ok, true)
  assert.equal(avatar.charged, 4)
  profile = avatar.profile
  const frame = buyCosmetic(profile, 'fino', before.stars)
  profile = frame.profile
  const again = buyCosmetic(profile, 'gafas', before.stars)
  assert.equal(again.charged, 0)
  assert.equal(again.profile.spentStars, profile.spentStars)
  const after = accountStanding({
    gameXp: 1400,
    gameStars: 14,
    spentStars: again.profile.spentStars
  })
  assert.equal(after.stars, before.stars)
  assert.equal(after.xp, before.xp)
  assert.equal(after.level.level, before.level.level)
  assert.equal(after.availableStars, 14 - 4 - 4)
  assert.equal(again.profile.avatar, 'gafas')
  assert.equal(buyCosmetic(emptyProfile(), 'barba', 2).error, 'saldo')
})

test('hay 8 avatares, cuatro de cada presentación, y los ids antiguos tienen retrato', () => {
  assert.equal(AVATARS.length, 8)
  assert.equal(AVATARS.filter(item => item.gender === 'f').length, 4)
  assert.equal(AVATARS.filter(item => item.gender === 'm').length, 4)
  const free = AVATARS.filter(item => item.cost === 0)
  assert.deepEqual(free.map(item => item.gender).sort(), ['f', 'm'])
  assert.deepEqual(AVATARS.map(item => item.cost).sort((left, right) => left - right), [0, 0, 4, 4, 6, 6, 8, 10])
  const fresh = emptyProfile()
  assert.equal(fresh.avatar, 'cinta')
  assert.equal(fresh.owned.includes('cinta'), true)
  assert.equal(fresh.owned.includes('bigote'), true)
  const chosen = buyCosmetic(fresh, 'bigote', 0)
  assert.equal(chosen.ok, true)
  assert.equal(chosen.charged, 0)
  assert.equal(chosen.profile.avatar, 'bigote')
  assert.equal(chosen.profile.spentStars, 0)
  const paid = buyCosmetic(fresh, 'gorra', 6)
  assert.equal(paid.charged, 6)
  assert.equal(paid.profile.avatar, 'gorra')
  for (const legacy of ['nodo', 'terminal', 'rombo', 'bucle']) {
    const mapped = resolveAvatarId(legacy)
    assert.equal(AVATARS.some(item => item.id === mapped), true)
    assert.equal(mapped === legacy, false)
    assert.equal(LEGACY_AVATARS[legacy], mapped)
    const profile = normalizeProfile({
      avatar: legacy,
      owned: [legacy, 'ninguno', 'marino'],
      spentStars: 3
    })
    assert.equal(profile.avatar, mapped)
    assert.equal(profile.owned.includes(legacy), true)
    assert.equal(profile.spentStars, 3)
    const markup = avatarMarkup(legacy)
    assert.match(markup, /<img.*\.png/)
    const entry = toPublicEntry({ avatar: legacy, level: 2, stars: 4 }, 'uid-legacy')
    assert.equal(entry.avatar, mapped)
  }
  for (const { id } of AVATARS) {
    const file = id === 'gafas' ? 'gafas-rosas' : id
    assert.ok(avatarMarkup(id).includes('/avatar-' + file + '.png'))
  }
  for (const legacy of ['nodo', 'terminal', 'rombo', 'bucle']) {
    assert.equal(rules.includes("'" + legacy + "'"), true, legacy)
  }
})

test('el ranking conserva el orden por nivel y estrellas e ignora el contador histórico', () => {
  const ranked = rankEntries([
    { alias: 'ALU-ZZZZ', level: 5, stars: 10, accumulatedSeconds: 99999, email: 'alguien@g.educaand.es' },
    { alias: 'ALU-AAAA', level: 5, stars: 10, accumulatedSeconds: 1, name: 'Alumno' },
    ...SAMPLE_CLASS
  ])
  assert.deepEqual(ranked.map(entry => entry.alias), [
    'ALU-K4M2', 'ALU-Q2PN', 'ALU-AAAA', 'ALU-ZZZZ', 'ALU-7HCD', 'ALU-BR2T'
  ])
  for (const entry of ranked) {
    assert.deepEqual(Object.keys(entry).sort(), PUBLIC_FIELDS.filter(field => field !== 'sessionSeconds').sort())
    assert.equal(JSON.stringify(entry).includes('@'), false)
    assert.equal(JSON.stringify(entry).includes('99999'), false)
  }
  const alias = anonymousAlias('alguien@g.educaand.es')
  assert.match(alias, /^ALU-[A-HJ-NP-Z2-7]{4}$/)
  assert.equal(alias.includes('@'), false)
  assert.equal(anonymousAlias('uid-estable'), anonymousAlias('uid-estable'))
  const stripped = toPublicEntry({ email: 'a@g.educaand.es', accumulatedSeconds: 40, level: 2, stars: 3 }, 'uid-a')
  assert.equal(stripped.email, undefined)
  assert.equal(stripped.accumulatedSeconds, undefined)
})

test('el ranking admite nombres visibles y mantiene separados a los alumnos con el mismo nombre', () => {
  assert.equal(normalizeDisplayName('  Mari\u0301a  José  '), 'María José')
  assert.equal(normalizeDisplayName('Ana M.'), 'Ana M.')
  for (const invalid of ['null@example.test', '<script>', 'Un nombre demasiado largo para mostrarlo en el ranking escolar']) {
    assert.equal(normalizeDisplayName(invalid), '')
  }
  const entries = rankEntries([
    { alias:'ALU-AAAA', displayName:'Ana M.', level:2, stars:4 },
    { alias:'ALU-BBBB', displayName:'Ana M.', level:2, stars:3 },
    { alias:'ALU-CCCC', displayName:'a@example.test', level:1, stars:2 }
  ])
  assert.deepEqual(entries.map(row => row.displayName || row.alias), ['Ana M.', 'Ana M.', 'ALU-CCCC'])
  assert.equal(toPublicEntry(entries[0]).displayName, undefined)
})

test('el tiempo en segundo plano suma la salida, con tope, y no guarda datos personales', () => {
  const entered = nextPresence(null, { type: 'enter', elapsedSeconds: 80 })
  assert.deepEqual(entered, { accumulatedSeconds: 0, lastMark: 'enter' })
  const left = nextPresence(entered, { type: 'exit', elapsedSeconds: 90 })
  assert.equal(left.accumulatedSeconds, 90)
  assert.equal(left.lastMark, 'exit')
  const capped = nextPresence(left, { type: 'exit', elapsedSeconds: 999999 })
  assert.equal(capped.accumulatedSeconds, 90 + MAX_SEGMENT_SECONDS)
  assert.equal(nextPresence(left, { type: 'exit', elapsedSeconds: -5 }).accumulatedSeconds, 90)
  assert.deepEqual(Object.keys(capped).sort(), ['accumulatedSeconds', 'lastMark'])
  assert.equal(MAX_SEGMENT_SECONDS, 43200)
  assert.ok(capped.accumulatedSeconds < MAX_ACCUMULATED_SECONDS)
})

test('la guía PRO reúne los cuatro patrones y el catálogo cabe en las reglas', () => {
  assert.deepEqual(GUIDE_PATTERNS.map(pattern => pattern.id), ['contador', 'acumulador', 'validacion', 'centinela'])
  assert.match(rules, /match \/players\/\{uid\}\/gameProgress\/circuito/)
  assert.match(rules, /match \/leaderboard\/\{uid\}/)
  assert.match(rules, /match \/players\/\{uid\}\/gradeClaims\/\{evaluation\}/)
  assert.match(rules, /match \/players\/\{uid\}\/presence\/state/)
  assert.match(rules, /accumulatedSeconds/)
  assert.match(rules, /keys\(\)\.hasOnly\(\['alias', 'avatar', 'frame', 'background', 'title', 'level', 'stars', 'sessionSeconds'\]\)/)
  for (const id of [...UNIQUE_IDS, ...TASK_IDS, ...COSMETICS.map(item => item.id), ...TITLE_IDS]) {
    assert.equal(rules.includes("'" + id + "'"), true, id)
  }
  assert.match(rules, /cost == 20000\b/)
  assert.match(rules, /43200/)
})
