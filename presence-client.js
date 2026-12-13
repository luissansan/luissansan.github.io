import { nextPresence } from './presence.js'

const PENDING_KEY = 'circuito-presencia-v1'
let flush = async () => {}

export function flushPresence() {
  return flush()
}

export function trackPresence(account, initial) {
  let current = initial || { accumulatedSeconds: 0, lastMark: 'exit' }
  try {
    const pending = JSON.parse(sessionStorage.getItem(PENDING_KEY) || 'null')
    if (pending?.accumulatedSeconds > current.accumulatedSeconds) current = pending
  } catch {
    // La marca local no es legible. Se sigue desde el estado ya cargado.
  }
  let openedAt = Date.now()
  let closed = true
  let tail = Promise.resolve()

  function remember(next) {
    current = next
    try {
      sessionStorage.setItem(PENDING_KEY, JSON.stringify(current))
    } catch {
      // Sin sessionStorage la marca sigue en memoria hasta el guardado.
    }
  }

  function enqueue(snapshot) {
    tail = tail.then(() => account.savePresence(snapshot)).catch(() => {})
    return tail
  }

  function enter() {
    closed = false
    openedAt = Date.now()
    remember(nextPresence(current, { type: 'enter' }))
    return enqueue(current)
  }

  function exit() {
    if (closed) return tail
    closed = true
    const elapsedSeconds = Math.max(0, (Date.now() - openedAt) / 1000)
    remember(nextPresence(current, { type: 'exit', elapsedSeconds }))
    return enqueue(current)
  }

  flush = exit
  enter()
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') exit()
    else enter()
  })
  window.addEventListener('pagehide', () => { exit() })
  window.addEventListener('beforeunload', () => { exit() })
}
