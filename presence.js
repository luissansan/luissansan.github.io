// Tiempo de uso en segundo plano. No se muestra y no entra en el ranking.
export const MAX_SEGMENT_SECONDS = 12 * 60 * 60
export const MAX_ACCUMULATED_SECONDS = 60 * 60 * 24 * 365 * 10

export function emptyPresence() {
  return { accumulatedSeconds: 0, lastMark: 'exit' }
}

function whole(value) {
  const number = Math.floor(Number(value))
  if (!Number.isFinite(number) || number < 0) return 0
  return Math.min(MAX_ACCUMULATED_SECONDS, number)
}

export function normalizePresence(input) {
  const source = input && typeof input === 'object' ? input : {}
  return {
    accumulatedSeconds: whole(source.accumulatedSeconds),
    lastMark: source.lastMark === 'enter' ? 'enter' : 'exit'
  }
}

export function nextPresence(state, mark = {}) {
  const current = normalizePresence(state)
  if (mark.type === 'enter') {
    return { accumulatedSeconds: current.accumulatedSeconds, lastMark: 'enter' }
  }
  if (mark.type === 'exit') {
    const elapsed = Math.min(MAX_SEGMENT_SECONDS, whole(mark.elapsedSeconds))
    return {
      accumulatedSeconds: Math.min(MAX_ACCUMULATED_SECONDS, current.accumulatedSeconds + elapsed),
      lastMark: 'exit'
    }
  }
  return current
}
