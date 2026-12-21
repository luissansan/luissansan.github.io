import { formatCount, levelProgress, studentLevel } from './progress.js'

// Periodo activo del +0,5. Cámbialo al empezar otra evaluación.
// El documento Firestore usa este id: solo cabe un canje por periodo.
export const EVALUATION_PERIOD = {
  id: '2026-1',
  label: '1.ª evaluación'
}

const MAX_POINTS = 1000000
export const HINT_COST = 100

export const GRADE_BOOST = {
  id: 'nota-esfuerzo',
  kind: 'grade',
  title: '+0,5 en nota por esfuerzo',
  detail: 'El canje queda pendiente para que el profesor lo revise. No modifica solo la nota ni abre el cuaderno de evaluación.',
  cost: 20000,
  minLevel: 4,
  minChallenges: 6,
  maxPerEvaluation: 1
}

const TITLES = [
  {
    id: 'aprendiz',
    kind: 'title',
    title: 'Aprendiz de Lógica',
    detail: 'Empiezas a ordenar pasos y decisiones.',
    cost: 300,
    unique: true,
    minLevel: 2,
    milestone: 'Nivel 2'
  },
  {
    id: 'arquitecto',
    kind: 'title',
    title: 'Arquitecto de Flujos',
    detail: 'Diseñas bifurcaciones y las conectas con sentido.',
    cost: 900,
    unique: true,
    minLevel: 4,
    milestone: 'Nivel 4'
  },
  {
    id: 'maestro',
    kind: 'title',
    title: 'Maestro del Algoritmo',
    detail: 'Dominas bucles, contadores y centinelas.',
    cost: 1800,
    unique: true,
    minLevel: 6,
    milestone: 'Nivel 6'
  }
]

const BADGES = [
  {
    id: 'pionero',
    kind: 'badge',
    title: 'Pionero TIC',
    detail: 'Has entrado en el circuito.',
    cost: 200,
    unique: true,
    minChallenges: 1,
    milestone: 'Completa 1 reto'
  },
  {
    id: 'binaria',
    kind: 'badge',
    title: 'Mente Binaria',
    detail: 'Te mueves con soltura entre Sí y No.',
    cost: 500,
    unique: true,
    minChallenges: 4,
    milestone: 'Completa 4 retos'
  },
  {
    id: 'bucles',
    kind: 'badge',
    title: 'Domador de Bucles',
    detail: 'Los ciclos ya no se te escapan.',
    cost: 800,
    unique: true,
    minChallenges: 7,
    milestone: 'Completa 7 retos'
  },
  {
    id: 'estrella',
    kind: 'badge',
    title: 'Estrella del Aula',
    detail: 'Mantienes un resultado alto en la ruta.',
    cost: 1400,
    unique: true,
    minStars: 18,
    milestone: 'Consigue 18 estrellas'
  }
]

const CONSUMABLES = [
  {
    id: 'pista',
    kind: 'consumable',
    consumable: 'hint',
    title: 'Comodín de pista',
    detail: 'Desbloquea la pista avanzada de un reto de Diagramas de flujo. Se canjea con puntos de pista de Juegos extra.',
    currency: 'hintPoints',
    cost: HINT_COST,
    maxStack: 5
  },
  {
    id: 'escudo',
    kind: 'consumable',
    consumable: 'shield',
    title: 'Escudo antifallo',
    detail: 'Perdona un fallo de comprobación en un reto sin restar estrellas.',
    cost: 250,
    maxStack: 5
  }
]

const GUIDE = {
  id: 'guia-pro',
  kind: 'guide',
  title: 'Guía PRO de patrones algorítmicos',
  detail: 'Contador, acumulador, validación de entrada y bucle con centinela.',
  cost: 500,
  unique: true,
  minLevel: 3,
  milestone: 'Nivel 3'
}

export const REWARDS = [...TITLES, ...BADGES, ...CONSUMABLES, GUIDE, {
  ...GRADE_BOOST,
  unique: false,
  milestone: 'Nivel ' + GRADE_BOOST.minLevel + ' y ' + GRADE_BOOST.minChallenges + ' retos'
}]

export const UNIQUE_IDS = REWARDS.filter(reward => reward.unique).map(reward => reward.id)
export const TITLE_IDS = TITLES.map(reward => reward.id)

const REASONS = {
  saldo: 'No tienes puntos disponibles suficientes.',
  'saldo-pista': 'No tienes suficientes puntos de pista. Gana 50 por cada reto de Juegos extra.',
  'guardado-pista': 'No se pudo guardar el canje. Inténtalo de nuevo cuando se restablezca el guardado.',
  'ya-canjeada': 'Ya tienes esta recompensa.',
  'tope-evaluacion': 'Ya has canjeado el +0,5 en esta evaluación.',
  nivel: 'Todavía no alcanzas el nivel que pide este hito.',
  retos: 'Todavía no has completado los retos que pide este hito.',
  estrellas: 'Todavía no reúnes las estrellas de este hito.',
  tope: 'Ya tienes el máximo que puedes guardar.',
  'no-existe': 'Esa recompensa no está en el catálogo.',
  'no-tuyo': 'Solo puedes equipar un título que ya hayas canjeado.',
  'no-titulo': 'Ese elemento no es un título.',
  agotado: 'No te quedan unidades.'
}

export function reasonText(error) {
  return REASONS[error] ?? 'No se puede canjear ahora.'
}

export function rewardById(id) {
  return REWARDS.find(reward => reward.id === id) ?? null
}

export function emptyWallet() {
  return {
    spentPoints: 0,
    spentHintPoints: 0,
    owned: [],
    equippedTitle: '',
    consumables: { hint: 0, shield: 0 },
    claims: []
  }
}

function whole(value, min, max) {
  const number = Math.floor(Number(value))
  if (!Number.isFinite(number)) return min
  return Math.min(max, Math.max(min, number))
}

function normalizeClaim(claim) {
  if (!claim || typeof claim !== 'object') return null
  if (!/^\d{4}-[1-3]$/.test(claim.evaluation ?? '')) return null
  const status = claim.status === 'revisado' ? 'revisado' : 'pendiente'
  const redeemedAt = typeof claim.redeemedAt === 'string' ? claim.redeemedAt : ''
  return {
    evaluation: claim.evaluation,
    cost: Number.isSafeInteger(claim.cost) && claim.cost > 0 ? claim.cost : GRADE_BOOST.cost,
    redeemedAt,
    status
  }
}

export function normalizeWallet(input) {
  const source = input && typeof input === 'object' ? input : {}
  const owned = []
  for (const id of source.owned ?? []) {
    if (UNIQUE_IDS.includes(id) && !owned.includes(id)) owned.push(id)
  }
  const equipped = TITLE_IDS.includes(source.equippedTitle) && owned.includes(source.equippedTitle)
    ? source.equippedTitle
    : ''
  const claims = []
  for (const claim of source.claims ?? []) {
    const clean = normalizeClaim(claim)
    if (clean && !claims.some(item => item.evaluation === clean.evaluation)) claims.push(clean)
  }
  return {
    spentPoints: whole(source.spentPoints, 0, MAX_POINTS),
    spentHintPoints: whole(source.spentHintPoints, 0, MAX_POINTS),
    owned,
    equippedTitle: equipped,
    consumables: {
      hint: whole(source.consumables?.hint, 0, 20),
      shield: whole(source.consumables?.shield, 0, 20)
    },
    claims
  }
}

export function walletForCloud(wallet) {
  const clean = normalizeWallet(wallet)
  return {
    spentPoints: clean.spentPoints,
    ...(clean.spentHintPoints ? { spentHintPoints: clean.spentHintPoints } : {}),
    owned: clean.owned,
    equippedTitle: clean.equippedTitle,
    consumables: { hint: clean.consumables.hint, shield: clean.consumables.shield }
  }
}

export function availablePoints(xp, wallet) {
  return Math.max(0, whole(xp, 0, MAX_POINTS) - whole(wallet?.spentPoints, 0, MAX_POINTS))
}

export function availableHintPoints(hintPoints, wallet) {
  const earned = Number(hintPoints)
  return Number.isFinite(earned)
    ? Math.max(0, Math.floor(earned) - whole(wallet?.spentHintPoints, 0, MAX_POINTS))
    : 0
}

export function accountStanding({
  gameXp = 0, gameStars = 0, taskXp = 0, taskStars = 0, spentPoints = 0, spentStars = 0,
  hintPoints = 0, spentHintPoints = 0
} = {}) {
  const xp = whole(gameXp, 0, MAX_POINTS) + whole(taskXp, 0, MAX_POINTS)
  const stars = whole(gameStars, 0, 100000) + whole(taskStars, 0, 100000)
  return {
    xp,
    stars,
    level: levelProgress(xp, stars),
    hintPoints,
    availableHintPoints: availableHintPoints(hintPoints, { spentHintPoints }),
    availablePoints: Math.max(0, xp - whole(spentPoints, 0, MAX_POINTS)),
    availableStars: Math.max(0, stars - whole(spentStars, 0, 100000))
  }
}

function milestoneBlock(reward, context) {
  const level = studentLevel(context.xp, context.stars)
  if (reward.minLevel && level < reward.minLevel) return 'nivel'
  if (reward.minChallenges && (context.completed ?? 0) < reward.minChallenges) return 'retos'
  if (reward.minStars && (context.stars ?? 0) < reward.minStars) return 'estrellas'
  return ''
}

export function gradeChecks(wallet, context) {
  const clean = normalizeWallet(wallet)
  const level = studentLevel(context.xp, context.stars)
  const claimed = clean.claims.some(claim => claim.evaluation === EVALUATION_PERIOD.id)
  return [
    { id: 'tope-evaluacion', label: 'Máximo ' + GRADE_BOOST.maxPerEvaluation + ' en ' + EVALUATION_PERIOD.label, ok: !claimed },
    { id: 'nivel', label: 'Nivel ' + GRADE_BOOST.minLevel + ' o superior', ok: level >= GRADE_BOOST.minLevel },
    { id: 'retos', label: GRADE_BOOST.minChallenges + ' retos completados', ok: (context.completed ?? 0) >= GRADE_BOOST.minChallenges },
    { id: 'saldo', label: formatCount(GRADE_BOOST.cost) + ' puntos disponibles', ok: availablePoints(context.xp, clean) >= GRADE_BOOST.cost }
  ]
}

function gradeBlock(wallet, context) {
  const failed = gradeChecks(wallet, context).find(check => !check.ok)
  return failed ? failed.id : ''
}

export function redeemReward(wallet, rewardId, context) {
  const current = normalizeWallet(wallet)
  const reward = rewardById(rewardId)
  if (!reward) return { ok: false, error: 'no-existe', wallet: current }
  if (reward.currency === 'hintPoints') {
    if (current.consumables.hint >= reward.maxStack) return { ok: false, error: 'tope', wallet: current }
    const outcome = spendHintPoints(current, context.hintPoints)
    if (outcome.ok) outcome.wallet.consumables.hint++
    return outcome
  }
  if (reward.unique && current.owned.includes(reward.id)) {
    return { ok: false, error: 'ya-canjeada', wallet: current }
  }
  const blocked = reward.kind === 'grade' ? gradeBlock(current, context) : milestoneBlock(reward, context)
  if (blocked) return { ok: false, error: blocked, wallet: current }
  if (availablePoints(context.xp, current) < reward.cost) {
    return { ok: false, error: 'saldo', wallet: current }
  }
  const next = normalizeWallet(current)
  next.spentPoints += reward.cost
  if (reward.kind === 'consumable') {
    const key = reward.consumable
    if (next.consumables[key] >= reward.maxStack) return { ok: false, error: 'tope', wallet: current }
    next.consumables = { ...next.consumables, [key]: next.consumables[key] + 1 }
  } else if (reward.kind === 'grade') {
    next.claims = [...next.claims, {
      evaluation: EVALUATION_PERIOD.id,
      cost: reward.cost,
      redeemedAt: typeof context.now === 'string' ? context.now : '',
      status: 'pendiente'
    }]
  } else {
    next.owned = [...next.owned, reward.id]
  }
  return { ok: true, wallet: normalizeWallet(next), claim: reward.kind === 'grade' ? next.claims.at(-1) : null }
}

function spendHintPoints(wallet, hintPoints) {
  if (availableHintPoints(hintPoints, wallet) < HINT_COST || wallet.spentHintPoints + HINT_COST > MAX_POINTS) {
    return { ok: false, error: 'saldo-pista', wallet }
  }
  return {
    ok: true,
    wallet: { ...wallet, spentHintPoints: wallet.spentHintPoints + HINT_COST }
  }
}

export function useAdvancedHint(wallet, hintPoints) {
  const current = normalizeWallet(wallet)
  if (current.consumables.hint > 0) return consumeConsumable(current, 'hint')
  return spendHintPoints(current, hintPoints)
}

export function equipTitle(wallet, titleId) {
  const current = normalizeWallet(wallet)
  if (!titleId) return { ok: true, wallet: { ...current, equippedTitle: '' } }
  const reward = rewardById(titleId)
  if (!reward || reward.kind !== 'title') return { ok: false, error: 'no-titulo', wallet: current }
  if (!current.owned.includes(titleId)) return { ok: false, error: 'no-tuyo', wallet: current }
  return { ok: true, wallet: { ...current, equippedTitle: titleId } }
}

export function consumeConsumable(wallet, key) {
  const current = normalizeWallet(wallet)
  if (key !== 'hint' && key !== 'shield') return { ok: false, error: 'no-existe', wallet: current }
  if (current.consumables[key] < 1) return { ok: false, error: 'agotado', wallet: current }
  return {
    ok: true,
    wallet: {
      ...current,
      consumables: { ...current.consumables, [key]: current.consumables[key] - 1 }
    }
  }
}

export function ownsGuide(wallet) {
  return normalizeWallet(wallet).owned.includes(GUIDE.id)
}
