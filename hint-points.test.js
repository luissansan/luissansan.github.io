import test from 'node:test'
import assert from 'node:assert/strict'
import { createAccount } from './account-store.js'
import { TOPICS, aggregateTopics } from './progress.js'
import {
  accountStanding, availableHintPoints, normalizeWallet, redeemReward, useAdvancedHint, walletForCloud
} from './rewards.js'

const legacy = { spentPoints: 450, owned: ['aprendiz'], equippedTitle: 'aprendiz', consumables: { hint: 0, shield: 1 } }
const filled = (count, mark) => ({ levels: Object.fromEntries(Array.from({ length: count }, (_, i) => ['l' + (i + 1), mark])) })

test('se ganan 50 puntos de pista por reto extra incluso al llegar al tope de XP y estrellas', () => {
  const summary = aggregateTopics(TOPICS, {
    circuito: filled(15, 3), 'caza-error': filled(10, 1), 'salida-libre': filled(15, 1)
  })
  assert.equal(summary.hintPoints, 1250)
  assert.deepEqual(summary.extra, { stars: 10, xp: 200 })
  assert.equal(summary.xp, 4700)
  assert.equal(summary.stars, 55)
  const future = { ...TOPICS.find(topic => topic.id === 'salida-libre'), id: 'otro-extra' }
  assert.equal(aggregateTopics([...TOPICS, future], {
    'caza-error': filled(10, 1), 'salida-libre': filled(15, 1), 'otro-extra': filled(3, 1)
  }).hintPoints, 1400)
  assert.equal(aggregateTopics(TOPICS, { circuito: filled(15, 3) }).hintPoints, 0)
  assert.equal(aggregateTopics(TOPICS, {
    'salida-libre': { levels: { l1: 1, l3: 1 } }
  }).hintPoints, 50)
})

test('cada reto del 11 al 15 de Salida libre suma una estrella del juego y 50 puntos de pista', () => {
  const withSalida = completed => aggregateTopics(TOPICS, { 'salida-libre': filled(completed, 1) })
  let previous = withSalida(10)
  for (let completed = 11; completed <= 15; completed++) {
    const current = withSalida(completed)
    const game = current.games.find(({ id }) => id === 'salida-libre')
    assert.equal(game.completed, completed)
    assert.equal(game.stars, completed)
    assert.equal(current.hintPoints - previous.hintPoints, 50)
    assert.deepEqual(current.extra, { stars: 10, xp: 200 })
    assert.equal(current.stars, previous.stars)
    assert.equal(current.xp, previous.xp)
    previous = current
  }
  assert.equal(previous.hintPoints, 750)
})

test('la cuenta antigua conserva su mochila y saldo de XP y empieza con cero puntos de pista gastados', () => {
  assert.equal(normalizeWallet(legacy).spentHintPoints, 0)
  assert.deepEqual(walletForCloud(legacy), legacy)
  assert.equal(availableHintPoints(150, legacy), 150)
  assert.equal(availableHintPoints(25, { spentHintPoints: 100 }), 0)
})

test('en la tienda un comodín cuesta 100 puntos de pista y el tope de mochila es cinco', () => {
  const here = { xp: 20000, stars: 40, completed: 15, hintPoints: 99 }
  assert.equal(redeemReward(legacy, 'pista', here).error, 'saldo-pista')
  here.hintPoints = 100
  const purchase = redeemReward(legacy, 'pista', here)
  assert.equal(purchase.ok, true)
  assert.equal(purchase.wallet.spentHintPoints, 100)
  assert.equal(purchase.wallet.spentPoints, 450)
  assert.deepEqual(purchase.wallet.consumables, { hint: 1, shield: 1 })
  assert.equal(availableHintPoints(100, purchase.wallet), 0)
  assert.equal(redeemReward({ ...legacy, consumables: { hint: 5 } }, 'pista', here).error, 'tope')
})

test('el uso avanzado gasta antes un comodín y permite pagar directamente sin añadir otro a la mochila', () => {
  const backpack = { ...legacy, consumables: { hint: 1, shield: 1 } }
  const first = useAdvancedHint(backpack, 100)
  assert.equal(first.wallet.consumables.hint, 0)
  assert.equal(first.wallet.spentHintPoints, 0)
  const second = useAdvancedHint(first.wallet, 100)
  assert.equal(second.ok, true)
  assert.equal(second.wallet.consumables.hint, 0)
  assert.equal(second.wallet.spentHintPoints, 100)
  assert.equal(second.wallet.spentPoints, 450)
  assert.equal(useAdvancedHint(second.wallet, 100).error, 'saldo-pista')
  const view = accountStanding({ gameXp: 1400, gameStars: 14, hintPoints: 100, ...second.wallet })
  assert.equal(view.availableHintPoints, 0)
  assert.equal(view.availablePoints, 950)
  assert.equal(view.level.level, 3)
})

test('dos cuentas abiertas usan el saldo confirmado y un guardado general conserva la moneda nueva', async () => {
  let wallet = legacy
  let queue = Promise.resolve()
  const session = {
    updateRewardState(_, update) {
      const current = queue.then(() => {
        const outcome = update(wallet)
        if (outcome.ok) wallet = walletForCloud(outcome.wallet)
        return outcome
      })
      queue = current
      return current
    }
  }
  const user = { uid: 'prueba-local' }
  const shop = createAccount({ session, user })
  const challenge = createAccount({ session, user })
  const [purchase, use] = await Promise.all([shop.buyHint(100), challenge.useHint(100)])
  assert.equal(purchase.ok, true)
  assert.equal(use.ok, true)
  assert.equal(use.wallet.spentHintPoints, 100)
  assert.equal(use.wallet.consumables.hint, 0)
  assert.equal((await challenge.useHint(100)).error, 'saldo-pista')
  await shop.saveWallet({ ...legacy, spentPoints: 700 })
  assert.equal(wallet.spentHintPoints, 100)
  assert.equal(wallet.consumables.hint, 0)
  assert.equal(wallet.spentPoints, 700)
})
