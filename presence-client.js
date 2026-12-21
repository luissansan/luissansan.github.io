const KEY = 'circuito-sesion-v1'
export const HEARTBEAT_MS = 60_000

function read(storage, key) {
  try {
    const item = JSON.parse(storage?.getItem(key) ?? 'null')
    if (Number.isSafeInteger(item?.start) && item.start > 0
      && Number.isSafeInteger(item.seen) && item.seen >= item.start) return item
  } catch {
    // Se puede continuar sin datos del navegador.
  }
  return null
}

function write(storage, key, value) {
  try {
    if (value) storage?.setItem(key, JSON.stringify(value))
    else storage?.removeItem(key)
  } catch {
    // Firestore conserva la última marca confirmada si el almacenamiento falla.
  }
}

function browserStorage(name) {
  try {
    return window[name]
  } catch {
    return null
  }
}

export function createSessionClock({ uid, save, tab, backup, now = Date.now, openedAt = now() }) {
  const key = KEY + ':' + uid
  const previous = read(backup, key)
  const existing = read(tab, key)
  const start = existing?.start ?? Math.max(openedAt, (previous?.start ?? 0) + 1)
  let seen = Math.max(start, existing?.seen ?? 0)
  let started = false
  let closed = false
  let tail = Promise.resolve()

  function mark(type) {
    if (closed) return tail
    const at = seen = Math.max(seen, now())
    const record = { start, seen: at }
    if (type === 'close') {
      closed = true
      write(tab, key, null)
    } else {
      write(tab, key, record)
    }
    const last = read(backup, key)
    if (!last || start > last.start || (start === last.start && at >= last.seen)) write(backup, key, record)

    tail = tail.then(async () => {
      if (!started) {
        await save({ type: 'start', start, at, backup: previous })
        started = true
      }
      if (type !== 'start') await save({ type, start, at })
    }).catch(() => {
      // La marca local permite reintentar sin volver a sumar el tramo confirmado.
    })
    return tail
  }

  return { start: () => mark('start'), touch: () => mark('heartbeat'), leave: () => mark('leave'), close: () => mark('close') }
}

export function trackSession(session, user, openedAt) {
  const controller = new AbortController()
  const options = { signal: controller.signal }
  const clock = createSessionClock({
    uid: user.uid,
    save: mark => session.writeSessionMark(user, mark),
    tab: browserStorage('sessionStorage'),
    backup: browserStorage('localStorage'),
    openedAt
  })
  let leaving = false
  function leave() {
    if (leaving) return
    leaving = true
    clock.leave()
  }
  function resume() {
    leaving = false
    clock.touch()
  }
  const ready = clock.start()
  const timer = setInterval(() => { if (!leaving) clock.touch() }, HEARTBEAT_MS)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') clock.touch()
    else resume()
  }, options)
  window.addEventListener('pagehide', leave, options)
  window.addEventListener('beforeunload', leave, options)
  window.addEventListener('pageshow', event => { if (event.persisted) resume() }, options)

  function dispose() {
    controller.abort()
    clearInterval(timer)
  }
  return {
    ready,
    dispose,
    close() {
      dispose()
      return clock.close()
    }
  }
}
