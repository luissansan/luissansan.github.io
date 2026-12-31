import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import test, { after, before } from 'node:test'
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing'
import { doc, getDoc, setDoc } from 'firebase/firestore'
import { buyCosmetic, emptyProfile, profileForCloud } from '../cosmetics.js'
import { accountStanding, emptyWallet, redeemReward, walletForCloud } from '../rewards.js'
import { aggregateTopics, TOPICS } from '../progress.js'

let env
before(async () => {
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST, 'Inicia el emulador de Firestore antes de ejecutar estas pruebas')
  env = await initializeTestEnvironment({
    projectId: 'demo-circuito',
    firestore: { rules: await readFile(new URL('../firestore.rules', import.meta.url), 'utf8') }
  })
})
after(async () => { await env?.cleanup() })

async function fixture(uid) {
  const identity = 'identidad-' + uid
  await env.withSecurityRulesDisabled(async context => {
    await setDoc(doc(context.firestore(), 'classMembers', identity), { enabled: true })
  })
  return env.authenticatedContext(uid, {
    email: identity, email_verified: true, firebase: { sign_in_provider: 'google.com' }
  }).firestore()
}

const progress = (db, uid) => doc(db, 'players', uid, 'gameProgress', 'bloques-escena')
const allStars = Object.fromEntries(Array.from({ length: 10 }, (_, index) => ['l' + (index + 1), 3]))

test('Bloques en escena admite un prefijo hasta l10, con mejoras de 1 a 3 estrellas', async () => {
  const uid = 'escena-prefijo'
  const own = progress(await fixture(uid), uid)
  await assertFails(setDoc(own, { levels: { l2: 1 } }))
  await assertFails(setDoc(own, { levels: { l1: 0 } }))
  await assertSucceeds(setDoc(own, { levels: { l1: 1 } }))
  await assertSucceeds(setDoc(own, { levels: { l1: 2, l2: 1 } }))
  await assertFails(setDoc(own, { levels: { l1: 2, l2: 1, l4: 2 } }))
  await assertFails(setDoc(own, { levels: { l1: 1, l2: 1 } }))
  await assertFails(setDoc(own, { levels: { l1: 2 } }))
  await assertFails(setDoc(own, { levels: { l1: 2, l2: 4 } }))
  await assertFails(setDoc(own, { levels: { l1: 2, l2: 2 }, xp: 100 }))
  await assertSucceeds(setDoc(own, { levels: allStars }))
  await assertFails(setDoc(own, { levels: { ...allStars, l11: 1 } }))
  assert.deepEqual((await getDoc(own)).data().levels, allStars)
})

test('el progreso de otro alumno y el de cuentas sin autorización están protegidos', async () => {
  const own = progress(await fixture('escena-autor'), 'escena-autor')
  await assertSucceeds(setDoc(own, { levels: { l1: 3 } }))
  const other = progress(await fixture('escena-otro'), 'escena-autor')
  await assertFails(getDoc(other))
  await assertFails(setDoc(other, { levels: allStars }))
  await assertFails(setDoc(progress(env.unauthenticatedContext().firestore(), 'escena-autor'), { levels: allStars }))
})

test('la tienda y el perfil aceptan compras ganadas con Bloques en escena sin generar puntos de pista', async () => {
  const uid = 'escena-canje'
  const db = await fixture(uid)
  await assertSucceeds(setDoc(progress(db, uid), { levels: allStars }))
  const summary = aggregateTopics(TOPICS, { 'bloques-escena': { levels: (await getDoc(progress(db, uid))).data().levels } })
  const view = accountStanding({ gameXp: summary.xp, gameStars: summary.stars, hintPoints: summary.hintPoints })
  const rewards = doc(db, 'players', uid, 'rewards', 'state')
  const profile = doc(db, 'players', uid, 'profile', 'state')
  await assertSucceeds(setDoc(rewards, walletForCloud(emptyWallet())))
  await assertSucceeds(setDoc(profile, profileForCloud(emptyProfile())))

  const title = redeemReward(emptyWallet(), 'aprendiz', { xp: view.xp, stars: view.stars })
  assert.equal(title.ok, true)
  await assertSucceeds(setDoc(rewards, walletForCloud(title.wallet)))

  const frame = buyCosmetic(emptyProfile(), 'burdeos', view.stars)
  assert.equal(frame.ok, true)
  await assertSucceeds(setDoc(profile, profileForCloud(frame.profile)))
  await assertFails(setDoc(rewards, { ...walletForCloud(title.wallet), spentHintPoints: 100, consumables: { hint: 1, shield: 0 } }))
})
