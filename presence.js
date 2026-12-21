// Contador histórico, independiente del reloj de sesión del ranking.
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

// El criterio del ranking usa un reloj independiente del contador histórico.
export const MAX_SESSION_SECONDS = 5 * 60 * 60

export function normalizeSessionSeconds(value) {
  return typeof value === 'number' ? whole(value) : 0
}

export function sessionDuration(start, end) {
  return Math.min(MAX_SESSION_SECONDS, Math.max(0, Math.floor((end - start) / 1000)))
}

export function normalizeSessionPresence(state) {
  const clock = state?.sessionClock
  return {
    sessionSeconds: normalizeSessionSeconds(state?.sessionSeconds),
    sessionClock: {
      start: clock?.start ?? 0,
      seen: clock?.seen ?? 0,
      credited: clock?.credited ?? 0,
      open: clock?.open === true
    }
  }
}

export function nextSessionPresence(state, mark) {
  const current = normalizeSessionPresence(state)
  const clock = current.sessionClock
  if (mark.start < clock.start || (mark.start === clock.start && !clock.open)) return current

  if (mark.start > clock.start) {
    if (mark.type !== 'start') return current
    const backup = mark.backup
    const seen = backup?.start === clock.start
      ? Math.max(clock.seen, Math.min(mark.start, backup.seen)) : clock.seen
    const remaining = clock.open ? sessionDuration(clock.start, seen) - clock.credited : 0
    return {
      sessionSeconds: whole(current.sessionSeconds + Math.max(0, remaining)),
      sessionClock: { start: mark.start, seen: Math.max(mark.start, mark.at, clock.seen), credited: 0, open: true }
    }
  }

  const seen = Math.max(clock.seen, mark.at)
  const ending = mark.type === 'leave' || mark.type === 'close'
  const credited = ending ? sessionDuration(clock.start, seen) : clock.credited
  return {
    sessionSeconds: whole(current.sessionSeconds + credited - clock.credited),
    sessionClock: { start: clock.start, seen, credited, open: mark.type !== 'close' }
  }
}
