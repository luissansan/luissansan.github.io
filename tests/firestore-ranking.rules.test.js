import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import test, { after, before } from 'node:test'
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing'
import { doc, getDoc, runTransaction, serverTimestamp, setDoc, writeBatch } from 'firebase/firestore'

const row = { alias: 'ALU-AAAA', avatar: 'cinta', frame: 'ninguno', background: 'marino', title: '', level: 2, stars: 9 }
const legacy = { accumulatedSeconds: 7000, lastMark: 'exit' }
const presenceDoc = (db, uid) => doc(db, 'players', uid, 'presence', 'state')
const leaderboardDoc = (db, uid) => doc(db, 'leaderboard', uid)
let env

before(async () => {
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST, 'Inicia el emulador de Firestore antes de ejecutar estas pruebas')
  env = await initializeTestEnvironment({
    projectId: 'demo-circuito',
    firestore: { rules: await readFile(new URL('../firestore.rules', import.meta.url), 'utf8') }
  })
})

after(async () => { await env?.cleanup() })

async function fixture(uid, { presence, board } = {}) {
  const identity = 'identidad-' + uid
  await env.withSecurityRulesDisabled(async context => {
    const db = context.firestore()
    await setDoc(doc(db, 'classMembers', identity), { enabled: true })
    if (presence) await setDoc(presenceDoc(db, uid), { ...legacy, ...presence, markAt: serverTimestamp() })
    if (board) await setDoc(leaderboardDoc(db, uid), board)
  })
  const db = env.authenticatedContext(uid, {
    email: identity, email_verified: true, firebase: { sign_in_provider: 'google.com' }
  }).firestore()
  return { db, presenceRef: presenceDoc(db, uid), rankRef: leaderboardDoc(db, uid) }
}

test('el ranking rechaza cero, la omisión y un valor distinto del total confirmado', async () => {
  const { rankRef } = await fixture('desfase', {
    presence: { sessionSeconds: 137 }, board: { ...row, sessionSeconds: 137 }
  })
  await assertFails(setDoc(rankRef, { ...row, sessionSeconds: 0 }))
  await assertFails(setDoc(rankRef, row))
  await assertFails(setDoc(rankRef, { ...row, sessionSeconds: 136 }))
  await assertFails(setDoc(rankRef, { ...row, sessionSeconds: 138 }))
  assert.equal((await getDoc(rankRef)).data().sessionSeconds, 137)
})

test('acepta publicar el valor exacto leído de presencia en la transacción', async () => {
  const { db, presenceRef, rankRef } = await fixture('publicacion', { presence: { sessionSeconds: 137 } })
  await assertSucceeds(runTransaction(db, async transaction => {
    const presence = await transaction.get(presenceRef)
    transaction.set(rankRef, { ...row, sessionSeconds: presence.data().sessionSeconds })
  }))
  assert.equal((await getDoc(rankRef)).data().sessionSeconds, 137)
})

test('permite crear una fila con cero cuando aún no existe el documento de presencia', async () => {
  const { rankRef } = await fixture('nueva')
  await assertFails(setDoc(rankRef, { ...row, sessionSeconds: 1 }))
  await assertSucceeds(setDoc(rankRef, row))
  await assertSucceeds(setDoc(rankRef, { ...row, sessionSeconds: 0 }))
})

test('presencia y ranking antiguos sin sessionSeconds siguen siendo compatibles', async () => {
  const { rankRef } = await fixture('antigua', { presence: legacy, board: row })
  await assertSucceeds(setDoc(rankRef, { ...row, stars: 10 }))
  await assertSucceeds(setDoc(rankRef, { ...row, stars: 10, sessionSeconds: 0 }))
  await assertFails(setDoc(rankRef, { ...row, stars: 10, sessionSeconds: legacy.accumulatedSeconds }))
})

function sessionClock(start, elapsed, open = true) {
  return { start, seen: start + elapsed * 1000, credited: elapsed, open }
}

test('acepta cerrar la sesión y publicar su total nuevo en la misma transacción', async () => {
  const start = Date.now() - 3_600_000
  const { db, presenceRef, rankRef } = await fixture('cierre', {
    presence: { sessionSeconds: 0, sessionClock: sessionClock(start, 0) }, board: row
  })
  await assertSucceeds(runTransaction(db, async transaction => {
    const presence = await transaction.get(presenceRef)
    const board = await transaction.get(rankRef)
    const sessionSeconds = presence.data().sessionSeconds + 240
    transaction.update(presenceRef, { sessionClock: sessionClock(start, 240, false), sessionSeconds, markAt: serverTimestamp() })
    if (board.exists()) transaction.update(rankRef, { sessionSeconds })
  }))
  assert.equal((await getDoc(presenceRef)).data().sessionSeconds, 240)
  assert.equal((await getDoc(rankRef)).data().sessionSeconds, 240)
})

test('rechaza todo el lote si el ranking conserva el total anterior al cierre', async () => {
  const start = Date.now() - 3_600_000
  const { db, presenceRef, rankRef } = await fixture('lote', {
    presence: { sessionSeconds: 0, sessionClock: sessionClock(start, 0) }, board: row
  })
  const batch = writeBatch(db)
  batch.update(presenceRef, { sessionClock: sessionClock(start, 240, false), sessionSeconds: 240, markAt: serverTimestamp() })
  batch.update(rankRef, { sessionSeconds: 0 })
  await assertFails(batch.commit())
  assert.equal((await getDoc(presenceRef)).data().sessionSeconds, 0)
  assert.equal((await getDoc(rankRef)).data().sessionSeconds ?? 0, 0)
})
