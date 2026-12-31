import { levels } from './diagramas-de-flujo/levels.js'

// Nivel 1: 0 XP y 0 estrellas.
// Nivel N: (N - 1) * LEVEL_XP_STEP XP y (N - 1) * LEVEL_STAR_STEP estrellas.
// Hay que cumplir las dos condiciones a la vez. Sube LEVEL_* para ajustar la curva.
export const LEVEL_XP_STEP = 500
export const LEVEL_STAR_STEP = 5
export const CIRCUITO_CHALLENGES = 15

// Cada estrella de Diagramas de flujo vale 100 pts. El reto 1 (l1) otorga
// 100, 200 o 300 pts según saque 1, 2 o 3 estrellas. Los quince retos usan
// la misma tasa, así que el total sigue siendo estrellas × 100 (máximo 4.500).
export const POINTS_PER_STAR = 100
export const EXTRA_XP_PER_STAR = 20
export const EXTRA_STAR_LIMIT = 10
export const EXTRA_XP_LIMIT = EXTRA_STAR_LIMIT * EXTRA_XP_PER_STAR
export const HINT_POINTS_PER_EXTRA_CHALLENGE = 50

export const CAZA_ERROR = {
  id: 'caza-error',
  title: 'Caza el error',
  description: 'Sigue la traza, localiza la instrucción que falla y pon a prueba tu corrección.',
  href: '/caza-el-error/',
  preview: 'caza-el-error',
  extra: true,
  challenges: 10,
  maxStars: 10,
  scores: [1],
  xpPerStar: EXTRA_XP_PER_STAR,
  xpFrom: 'stars'
}

export const SALIDA_LIBRE = {
  id: 'salida-libre',
  title: 'Salida libre',
  description: 'Desliza las piezas y abre un camino para la bola en un tablero de 6 × 6.',
  href: '/salida-libre/',
  preview: 'salida-libre',
  extra: true,
  challenges: 15,
  maxStars: 15,
  scores: [1],
  xpPerStar: EXTRA_XP_PER_STAR,
  xpFrom: 'stars'
}

export const PLANO_PROYECTO = {
  id: 'plano-proyecto',
  title: 'Plano del proyecto',
  description: 'Decide qué objeto hace cada cosa y qué evento la activa antes de programar en Scratch.',
  href: '/plano-del-proyecto/',
  preview: 'plano-proyecto',
  extra: true,
  challenges: 10,
  maxStars: 10,
  scores: [1],
  xpPerStar: EXTRA_XP_PER_STAR,
  xpFrom: 'stars'
}

export const BLOQUES_ESCENA = {
  id: 'bloques-escena',
  title: 'Bloques en escena',
  description: 'Programa con bloques al estilo de Scratch. Explora coordenadas, bucles, variables y mensajes.',
  href: '/bloques-en-escena/',
  preview: 'bloques-escena',
  challenges: 10,
  maxStars: 30,
  scores: [1, 2, 3],
  xpPerStar: POINTS_PER_STAR,
  xpFrom: 'stars'
}

// Registro de temas. Cada entrada lee players/{uid}/gameProgress/{id}. xpFrom:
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
    xpPerStar: POINTS_PER_STAR,
    xpFrom: 'stars'
  },
  BLOQUES_ESCENA,
  CAZA_ERROR,
  SALIDA_LIBRE,
  PLANO_PROYECTO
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

export const CHALLENGE_SCALE = levels.map((level, index) => ({
  id: 'l' + (index + 1),
  index: index + 1,
  title: level.title,
  pointsPerStar: POINTS_PER_STAR,
  maxPoints: 3 * POINTS_PER_STAR
}))

export const FIRST_CHALLENGE = CHALLENGE_SCALE[0]

export function pointsForScore(stars) {
  return [1, 2, 3].includes(stars) ? stars * POINTS_PER_STAR : 0
}

export function pointsFromLevels(saved, challenges = CHALLENGE_SCALE.length) {
  const normalized = normalizeProgress(saved, challenges)
  return CHALLENGE_SCALE.slice(0, challenges).reduce(
    (sum, row) => sum + pointsForScore(normalized[row.id] ?? 0),
    0
  )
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
export function normalizeProgress(progress = {}, challenges = CIRCUITO_CHALLENGES, scores = [1, 2, 3]) {
  const source = progress && typeof progress === 'object' ? progress : {}
  const results = {}
  for (let level = 1; level <= challenges; level++) {
    const score = source['l' + level]
    if (!scores.includes(score)) break
    results['l' + level] = score
  }
  return results
}

export function summarizeTopic(topic, data = {}) {
  const source = data && typeof data === 'object' ? data : {}
  const levels = normalizeProgress(source.levels, topic.challenges, topic.scores)
  const stars = Object.values(levels).reduce((sum, score) => sum + score, 0)
  const xp = topic.xpFrom === 'field'
    ? Math.floor(clean(source.xp))
    : stars * topic.xpPerStar
  return {
    id: topic.id,
    title: topic.title,
    description: topic.description,
    href: topic.href,
    preview: topic.preview,
    extra: topic.extra === true,
    completed: Object.keys(levels).length,
    challenges: topic.challenges,
    stars,
    maxStars: topic.maxStars,
    xp
  }
}

export function aggregateTopics(topics, documentsById = {}) {
  const games = topics.map(topic => summarizeTopic(topic, documentsById[topic.id] ?? {}))
  const extraGames = games.filter(game => game.extra)
  const required = games.filter(game => !game.extra)
  const extra = {
    stars: Math.min(EXTRA_STAR_LIMIT, extraGames.reduce((sum, game) => sum + game.stars, 0)),
    xp: Math.min(EXTRA_XP_LIMIT, extraGames.reduce((sum, game) => sum + game.xp, 0))
  }
  const stars = required.reduce((sum, game) => sum + game.stars, extra.stars)
  const xp = required.reduce((sum, game) => sum + game.xp, extra.xp)
  const hintPoints = extraGames.reduce((sum, game) => sum + game.completed * HINT_POINTS_PER_EXTRA_CHALLENGE, 0)
  return { games, stars, xp, extra, hintPoints, level: levelProgress(xp, stars) }
}
