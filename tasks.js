import { CIRCUITO_CHALLENGES, normalizeProgress } from './progress.js'

// Las ligadas se reclaman cuando el progreso de Diagramas de flujo ya las cumple.
// Las manuales las marca el alumno una sola vez, cuando de verdad las ha hecho.
export const TASKS = [
  {
    id: 'supera-reto-1',
    kind: 'linked',
    title: 'Supera el primer reto',
    detail: 'Completa «Enciende la consola» en Diagramas de flujo.',
    xp: 50,
    stars: 0,
    ready: levels => (levels.l1 ?? 0) >= 1
  },
  {
    id: 'reto-1-perfecto',
    kind: 'linked',
    title: 'Tres estrellas en el reto 1',
    detail: 'Consigue la mejor marca en «Enciende la consola».',
    xp: 0,
    stars: 1,
    ready: levels => levels.l1 === 3
  },
  {
    id: 'cinco-retos',
    kind: 'linked',
    title: 'Cinco retos del circuito',
    detail: 'Supera cinco retos de Diagramas de flujo.',
    xp: 100,
    stars: 0,
    ready: levels => Object.keys(levels).length >= 5
  },
  {
    id: 'bucle-trazado',
    kind: 'linked',
    title: 'Entra en los bucles',
    detail: 'Supera el reto 6, «Tres vueltas».',
    xp: 0,
    stars: 1,
    ready: levels => (levels.l6 ?? 0) >= 1
  },
  {
    id: 'circuito-completo',
    kind: 'linked',
    title: 'Ruta completa',
    detail: 'Supera los quince retos de Diagramas de flujo.',
    xp: 150,
    stars: 1,
    ready: levels => Object.keys(levels).length >= CIRCUITO_CHALLENGES
  },
  {
    id: 'traza-contador',
    kind: 'manual',
    title: 'Traza un contador',
    detail: 'En el cuaderno, recorre un contador del 1 al 3 y márcalo solo cuando lo hayas hecho.',
    xp: 40,
    stars: 0
  },
  {
    id: 'explica-acumulador',
    kind: 'manual',
    title: 'Contador y acumulador',
    detail: 'Explica con tus palabras la diferencia entre un contador y un acumulador.',
    xp: 40,
    stars: 0
  },
  {
    id: 'centinela',
    kind: 'manual',
    title: 'Bucle con centinela',
    detail: 'Escribe un bucle que se detenga al leer el centinela −1.',
    xp: 0,
    stars: 1
  },
  {
    id: 'valida-entrada',
    kind: 'manual',
    title: 'Valida una entrada',
    detail: 'Dibuja una lectura que se repite cuando el dato no es válido.',
    xp: 40,
    stars: 0
  }
]

export const TASK_IDS = TASKS.map(task => task.id)

export function emptyTasks() {
  return { claimed: [] }
}

export function normalizeTasks(input) {
  const source = input && typeof input === 'object' ? input : {}
  const claimed = []
  for (const id of source.claimed ?? []) {
    if (TASK_IDS.includes(id) && !claimed.includes(id)) claimed.push(id)
  }
  return { claimed }
}

export function taskById(id) {
  return TASKS.find(task => task.id === id) ?? null
}

export function claimTask(state, taskId, levels) {
  const current = normalizeTasks(state)
  const task = taskById(taskId)
  if (!task) return { ok: false, error: 'no-existe', state: current }
  if (current.claimed.includes(task.id)) return { ok: false, error: 'ya-reclamada', state: current }
  const progress = normalizeProgress(levels ?? {}, CIRCUITO_CHALLENGES)
  if (task.kind === 'linked' && !task.ready(progress)) {
    return { ok: false, error: 'pendiente', state: current }
  }
  return {
    ok: true,
    state: { claimed: [...current.claimed, task.id] },
    grant: { xp: task.xp, stars: task.stars }
  }
}

export function taskBonus(state) {
  const current = normalizeTasks(state)
  return current.claimed.reduce((bonus, id) => {
    const task = taskById(id)
    if (!task) return bonus
    return { xp: bonus.xp + task.xp, stars: bonus.stars + task.stars }
  }, { xp: 0, stars: 0 })
}

export function taskSnapshot(state, levels) {
  const current = normalizeTasks(state)
  const progress = normalizeProgress(levels ?? {}, CIRCUITO_CHALLENGES)
  let ready = 0
  let claimed = 0
  for (const task of TASKS) {
    if (current.claimed.includes(task.id)) claimed += 1
    else if (task.kind === 'manual' || task.ready(progress)) ready += 1
  }
  return { ready, claimed, total: TASKS.length }
}

export function taskReason(error) {
  return {
    'ya-reclamada': 'Esta tarea ya está reclamada.',
    pendiente: 'Este reto todavía no está superado.',
    'no-existe': 'Esa tarea no está en la lista.'
  }[error] ?? 'No se puede reclamar ahora.'
}
