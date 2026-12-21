import test from 'node:test'
import assert from 'node:assert/strict'
import { createSessionClock } from './presence-client.js'
import { MAX_SESSION_SECONDS, MAX_ACCUMULATED_SECONDS, nextSessionPresence, normalizeSessionPresence } from './presence.js'

const origin = 1_800_000_000_000
const legacy = { accumulatedSeconds: 7000, lastMark: 'exit' }
const store = () => {
  const values = new Map()
  return { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) }
}

function browser(initial = legacy) {
  let state = initial
  let at = origin
  let online = true
  const backup = store()
  return {
    skip(seconds) { at += 1000 * seconds },
    network(enabled) { online = enabled },
    get state() { return state },
    tab(storage = store(), recoveryStore = backup) {
      return createSessionClock({
        uid: 'prueba',
        tab: storage,
        backup: recoveryStore,
        now: () => at,
        async save(mark) {
          if (!online) throw new Error('Sin conexión')
          state = { ...state, ...nextSessionPresence(state, mark) }
        }
      })
    }
  }
}

test('el criterio nuevo parte de cero y conserva el acumulado anterior', async () => {
  assert.equal(normalizeSessionPresence(legacy).sessionSeconds, 0)
  const app = browser()
  const page = app.tab()
  await page.start()
  assert.equal(app.state.sessionClock.open, true)
  assert.equal(app.state.sessionSeconds, 0)
  app.skip(180)
  await page.close()
  assert.equal(app.state.sessionSeconds, 180)
  assert.equal(app.state.sessionClock.open, false)
  assert.equal(app.state.accumulatedSeconds, 7000)
  await page.close()
  assert.equal(app.state.sessionSeconds, 180)
})

test('el cierre de una sesión larga suma exactamente cinco horas', async () => {
  const app = browser()
  const page = app.tab()
  await page.start()
  app.skip(6 * 3600)
  await page.close()
  assert.equal(MAX_SESSION_SECONDS, 18000)
  assert.equal(app.state.sessionSeconds, 18000)
  assert.equal(app.state.sessionClock.credited, 18000)
  const another = app.tab()
  await another.start()
  app.skip(25)
  await another.close()
  assert.equal(app.state.sessionSeconds, 18025)
})

test('navegar, volver y recargar conserva el inicio, incluso después de una marca de salida', async () => {
  const sharedTab = store()
  const app = browser()
  for (let index = 0; index < 8; index++) {
    const page = app.tab(sharedTab)
    await page.start()
    assert.equal(app.state.sessionClock.start, origin)
    app.skip(index === 0 ? 17_950 : 20)
    if (index < 7) {
      await page.leave()
      await page.leave()
      assert.equal(app.state.sessionClock.open, true)
    } else await page.close()
  }
  assert.equal(app.state.sessionSeconds, 18_000)
  assert.equal(app.state.sessionClock.open, false)
})

test('un abandono normal guarda la salida y el siguiente acceso no la suma dos veces', async () => {
  const app = browser()
  const page = app.tab()
  await page.start()
  app.skip(190)
  await page.leave()
  assert.equal(app.state.sessionSeconds, 190)
  app.skip(300)
  const next = app.tab()
  await next.start()
  assert.equal(app.state.sessionSeconds, 190)
  app.skip(10)
  await next.close()
  assert.equal(app.state.sessionSeconds, 200)
})

test('un cierre abrupto recupera el último heartbeat confirmado, sin sumar el intervalo hasta volver', async () => {
  const app = browser()
  const page = app.tab()
  await page.start()
  app.skip(120)
  await page.touch()
  assert.equal(app.state.sessionSeconds, 0)
  app.skip(7200)
  await app.tab(store(), store()).start()
  assert.equal(app.state.sessionSeconds, 120)
})

test('si se pierde la red al salir, la marca local recupera el tramo con el mismo límite', async () => {
  const app = browser()
  const page = app.tab()
  await page.start()
  app.skip(180)
  await page.touch()
  app.network(false)
  app.skip(25_000)
  await page.leave()
  assert.equal(app.state.sessionSeconds, 0)
  app.network(true)
  app.skip(900)
  await app.tab().start()
  assert.equal(app.state.sessionSeconds, 18_000)
})

test('una salida de una página anterior no puede cerrar la sesión activa de otra pestaña', async () => {
  const app = browser()
  const first = app.tab()
  await first.start()
  app.skip(10)
  await first.touch()
  app.skip(5)
  const second = app.tab()
  await second.start()
  app.skip(25)
  await first.close()
  assert.equal(app.state.sessionClock.open, true)
  await second.close()
  assert.equal(app.state.sessionSeconds, 35)
})

test('la suma se satura en el máximo total establecido', async () => {
  const app = browser({ ...legacy, sessionSeconds: MAX_ACCUMULATED_SECONDS - 4 })
  const page = app.tab()
  await page.start()
  app.skip(15)
  await page.close()
  assert.equal(app.state.sessionSeconds, MAX_ACCUMULATED_SECONDS)
})
