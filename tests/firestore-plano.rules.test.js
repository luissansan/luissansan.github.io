import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import test, { after, before } from 'node:test'
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing'
import { deleteDoc, doc, getDoc, setDoc } from 'firebase/firestore'
import { emptyWallet, walletForCloud } from '../rewards.js'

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

const progress = (db, uid, game = 'plano-proyecto') => doc(db, 'players', uid, 'gameProgress', game)
const completed = count => ({ levels: Object.fromEntries(
  Array.from({ length: count }, (_, i) => ['l' + (i + 1), 1])
) })

test('Plano del proyecto admite l1–l10 con una estrella, en orden y sin borrar progreso', async () => {
  const uid = 'plano-progreso'
  const ref = progress(await fixture(uid), uid)
  await assertFails(setDoc(ref, { levels: { l2: 1 } }))
  await assertFails(setDoc(ref, { levels: { l1: 2 } }))
  await assertSucceeds(setDoc(ref, completed(1)))
  await assertFails(setDoc(ref, { levels: { l1: 1, l3: 1 } }))
  await assertFails(setDoc(ref, { levels: { l1: 1, l2: 1 }, xp: 100 }))
  await assertSucceeds(setDoc(ref, completed(10)))
  await assertFails(setDoc(ref, completed(11)))
  await assertFails(setDoc(ref, completed(9)))
  await assertFails(deleteDoc(ref))
  assert.deepEqual((await getDoc(ref)).data(), completed(10))
  const other = progress(await fixture('plano-otro'), uid)
  await assertFails(getDoc(other))
  await assertFails(setDoc(other, completed(10)))
})

test('los retos de Plano se suman al saldo de pista usado en tienda y en un canje directo', async () => {
  const uid = 'plano-canje'
  const db = await fixture(uid)
  const levels = progress(db, uid)
  const rewards = doc(db, 'players', uid, 'rewards', 'state')
  const wallet = walletForCloud(emptyWallet())
  await assertSucceeds(setDoc(rewards, wallet))
  await assertSucceeds(setDoc(levels, completed(1)))
  const purchased = { ...wallet, spentHintPoints: 100, consumables: { hint: 1, shield: 0 } }
  await assertFails(setDoc(rewards, purchased))
  await assertSucceeds(setDoc(levels, completed(2)))
  await assertSucceeds(setDoc(rewards, purchased))
  await assertSucceeds(setDoc(rewards, { ...purchased, consumables: wallet.consumables }))
  await assertSucceeds(setDoc(progress(db, uid, 'caza-error'), completed(1)))
  await assertSucceeds(setDoc(progress(db, uid, 'salida-libre'), completed(1)))
  await assertSucceeds(setDoc(rewards, { ...wallet, spentHintPoints: 200 }))
  await assertFails(setDoc(rewards, { ...wallet, spentHintPoints: 300 }))
  assert.equal((await getDoc(rewards)).data().spentHintPoints, 200)
})
