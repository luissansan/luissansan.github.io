// Nivel 1: 0 XP y 0 estrellas.
// Nivel N: (N - 1) * LEVEL_XP_STEP XP y (N - 1) * LEVEL_STAR_STEP estrellas.
// Hay que cumplir las dos condiciones a la vez. Sube LEVEL_* para ajustar la curva.
export const LEVEL_XP_STEP = 500
export const LEVEL_STAR_STEP = 5
const CIRCUITO_CHALLENGES = 15

// Registro de temas. Cada entrada lee players/{uid}/gameProgress/{id}
// sin pedir colecciones nuevas. xpFrom:
//   'stars' — la XP sale de las estrellas (xpPerStar). Así funciona circuito hoy.
//   'field' — la XP es el número xp del documento, independiente de las estrellas.
export const TOPICS = [
  {
    id: 'circuito',
    title: 'Diagramas de flujo',
    description: 'Ordena pasos, toma decisiones y construye diagramas de flujo en quince retos.',
    href: '/diagramas-de-flujo/',
    challenges: CIRCUITO_CHALLENGES,
    maxStars: CIRCUITO_CHALLENGES * 3,
    xpPerStar: 100,
    xpFrom: 'stars'
  }
]

function clean(value) {
  const number = Number(value)
  if (!Number.isFinite(number) || number < 0) return 0
  return number
}

function steps(rules = {}) {
  return {
    xpStep: rules.xpStep ?? LEVEL_XP_STEP,
    starStep: rules.starStep ?? LEVEL_STAR_STEP
  }
}

export function studentLevel(xp, stars, rules) {
  const { xpStep, starStep } = steps(rules)
  const safeXp = Math.floor(clean(xp))
  const safeStars = Math.floor(clean(stars))
  const fromXp = Math.floor(safeXp / xpStep) + 1
  const fromStars = Math.floor(safeStars / starStep) + 1
  return Math.min(fromXp, fromStars)
}

export function levelProgress(xp, stars, rules) {
  const { xpStep, starStep } = steps(rules)
  const safeXp = Math.floor(clean(xp))
  const safeStars = Math.floor(clean(stars))
  const level = studentLevel(safeXp, safeStars, { xpStep, starStep })
  const xpInto = safeXp - (level - 1) * xpStep
  const starsInto = safeStars - (level - 1) * starStep
  const xpMissing = Math.max(0, level * xpStep - safeXp)
  const starsMissing = Math.max(0, level * starStep - safeStars)
  const xpRatio = Math.min(1, xpInto / xpStep)
  const starsRatio = Math.min(1, starsInto / starStep)
  return {
    level,
    next: level + 1,
    xp: safeXp,
    stars: safeStars,
    xpMissing,
    starsMissing,
    xpRatio,
    starsRatio,
    ratio: Math.min(xpRatio, starsRatio)
  }
}

export function formatCount(value) {
  return Math.trunc(Math.max(0, clean(value))).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

export function formatLevelGap(progress) {
  const { next, xpMissing, starsMissing } = progress
  if (xpMissing === 0 && starsMissing === 0) return 'Nivel ' + progress.level
  const xpText = formatCount(xpMissing) + ' XP'
  const starsText = starsMissing + ' ★'
  if (xpMissing > 0 && starsMissing > 0) {
    return 'Faltan ' + xpText + ' y ' + starsText + ' para el nivel ' + next
  }
  if (xpMissing === 1) return 'Falta ' + xpText + ' para el nivel ' + next
  if (starsMissing === 1) return 'Falta ' + starsText + ' para el nivel ' + next
  if (xpMissing > 0) return 'Faltan ' + xpText + ' para el nivel ' + next
  return 'Faltan ' + starsText + ' para el nivel ' + next
}

export function formatTopicScore(game) {
  return game.completed + '/' + game.challenges + ' retos · ★ ' + game.stars + '/' + game.maxStars
}

// Misma regla que el juego: solo cuentan marcas 1, 2 o 3 seguidas desde l1.
export function normalizeProgress(progress = {}, challenges = CIRCUITO_CHALLENGES) {
  const source = progress && typeof progress === 'object' ? progress : {}
  const results = {}
  for (let level = 1; level <= challenges; level++) {
    const score = source['l' + level]
    if (![1, 2, 3].includes(score)) break
    results['l' + level] = score
  }
  return results
}

export function summarizeTopic(topic, data = {}) {
  const source = data && typeof data === 'object' ? data : {}
  const levels = normalizeProgress(source.levels ?? {}, topic.challenges)
  const stars = Object.values(levels).reduce((sum, score) => sum + score, 0)
  const xp = topic.xpFrom === 'field'
    ? Math.floor(clean(source.xp))
    : stars * topic.xpPerStar
  return {
    id: topic.id,
    title: topic.title,
    description: topic.description,
    href: topic.href,
    completed: Object.keys(levels).length,
    challenges: topic.challenges,
    stars,
    maxStars: topic.maxStars,
    xp
  }
}

export function aggregateTopics(topics, documentsById = {}) {
  const games = topics.map(topic => summarizeTopic(topic, documentsById[topic.id] ?? {}))
  const stars = games.reduce((sum, game) => sum + game.stars, 0)
  const xp = games.reduce((sum, game) => sum + game.xp, 0)
  return { games, stars, xp, level: levelProgress(xp, stars) }
}
