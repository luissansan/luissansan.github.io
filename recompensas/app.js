import { composeAccount, loadSummary, publishStanding } from '../account-store.js?v=salida-libre'
import { openPage } from '../boot.js?v=salida-libre'
import { openGuide } from '../guide-pro.js'
import { trackPresence } from '../presence-client.js'
import { el, formatWhen, meter, pageHero } from '../present.js?v=barra-v2'
import { formatCount } from '../progress.js?v=salida-libre'
import {
  EVALUATION_PERIOD, GRADE_BOOST, REWARDS, equipTitle, gradeChecks, ownsGuide, reasonText,
  redeemReward
} from '../rewards.js?v=salida-libre'

const get = id => document.getElementById(id)

openPage({
  vista: 'tienda',
  get,
  conceal() { get('content').hidden = true },
  async run(ctx) {
    const summary = await loadSummary(ctx)
    let model = composeAccount(summary, ctx.stored.tasks, ctx.stored.wallet, ctx.stored.profile)
    let busy = false
    let status = ''
    let focusId = ''
    const content = get('content')

    function situation() {
      return {
        xp: model.view.xp,
        stars: model.view.stars,
        hintPoints: model.view.hintPoints,
        completed: model.summary.games[0]?.completed ?? 0,
        now: new Date().toISOString()
      }
    }

    function paint() {
      const view = model.view
      const wallet = model.wallet
      const here = situation()
      content.replaceChildren(pageHero(
        'TIENDA',
        'Recompensas',
        'Canjea puntos. La XP, las estrellas totales y el nivel se quedan como están.'
      ))
      if (ctx.account.notice) content.append(el('p', 'cloud-notice', ctx.account.notice))
      const balance = el('section', 'balance card-panel')
      balance.dataset.level = String(view.level.level)
      balance.dataset.stars = String(view.stars)
      balance.dataset.xp = String(view.xp)
      balance.dataset.available = String(view.availablePoints)
      balance.dataset.availableHintPoints = String(view.availableHintPoints)
      balance.append(el('p', 'economy-copy', 'Consigue 50 puntos de pista por reto de Juegos extra y canjéalos por comodines.'))
      const meters = el('div', 'meter-row')
      meters.append(meter('Puntos disponibles', formatCount(view.availablePoints), 'pts', 'xp'))
      meters.append(meter('Puntos de pista', formatCount(view.availableHintPoints), 'pts', 'stars'))
      meters.append(meter('XP total', formatCount(view.xp), 'XP', 'level'))
      balance.append(meters)
      balance.append(el('p', 'muted-line', 'Nivel ' + view.level.level + ' · Retos completados: ' + here.completed
        + ' · Estrellas totales: ' + formatCount(view.stars)))
      if (status) {
        const live = el('p', 'shop-status', status)
        live.setAttribute('role', 'status')
        balance.append(live)
      }
      content.append(balance)
      content.append(gradeCard(wallet, here))
      content.append(group('Títulos', 'title', 'Se equipa uno. El hito es el nivel.'))
      content.append(group('Insignias', 'badge', 'Se coleccionan. Cada una pide un hito.'))
      content.append(group('Ventajas en Diagramas de flujo', 'consumable', 'Se pueden canjear más de una vez, hasta cinco.'))
      content.append(group('Contenido', 'guide', 'La guía se consulta aquí y dentro del juego.'))
      content.hidden = false
      get('gate').hidden = true
      if (focusId) content.querySelector('[data-id="' + focusId + '"]')?.focus()
    }

    function gradeCard(wallet, here) {
      const section = el('section', 'grade-card card-panel')
      section.append(el('p', 'eyebrow', 'DESTACADA'))
      section.append(el('h2', '', GRADE_BOOST.title))
      section.append(el('p', '', GRADE_BOOST.detail))
      section.append(el('p', 'cost-line', formatCount(GRADE_BOOST.cost) + ' pts · ' + EVALUATION_PERIOD.label))
      const checks = el('ul', 'check-list')
      for (const check of gradeChecks(wallet, here)) {
        checks.append(el('li', check.ok ? 'ok' : 'pending', (check.ok ? 'Cumple · ' : 'Falta · ') + check.label))
      }
      section.append(checks)
      const outcome = redeemReward(wallet, GRADE_BOOST.id, here)
      const button = el('button', 'btn filled button primary', outcome.ok ? 'Canjear +0,5' : 'Aún no se puede canjear')
      button.type = 'button'
      button.dataset.act = 'redeem'
      button.dataset.id = GRADE_BOOST.id
      button.disabled = busy || !outcome.ok
      section.append(button)
      if (!outcome.ok) section.append(el('p', 'muted-line', reasonText(outcome.error)))
      const claim = wallet.claims.find(item => item.evaluation === EVALUATION_PERIOD.id)
      if (claim) section.append(receipt(claim))
      return section
    }

    function receipt(claim) {
      const box = el('div', 'receipt')
      box.append(el('h3', '', 'Comprobante'))
      box.append(line('Evaluación', EVALUATION_PERIOD.label))
      box.append(line('Coste', formatCount(claim.cost) + ' pts'))
      box.append(line('Fecha', formatWhen(claim.redeemedAt)))
      box.append(line('Estado', claim.status === 'revisado' ? 'Revisado por el profesor' : 'Pendiente de revisión'))
      return box
    }

    function line(label, value) {
      const row = el('p', 'receipt-line')
      row.append(el('span', '', label), document.createTextNode(' '), el('strong', '', value))
      return row
    }

    function group(title, kind, intro) {
      const section = el('section', 'shop-group')
      section.append(el('h2', '', title), el('p', 'muted-line', intro))
      const grid = el('div', 'shop-grid')
      for (const reward of REWARDS.filter(item => item.kind === kind)) grid.append(card(reward))
      section.append(grid)
      return section
    }

    function card(reward) {
      const here = situation()
      const owned = model.wallet.owned.includes(reward.id)
      const article = el('article', 'shop-card card-panel')
      article.append(el('h3', '', reward.title))
      article.append(el('p', '', reward.detail))
      if (reward.milestone) article.append(el('p', 'milestone', 'Hito · ' + reward.milestone))
      article.append(el('p', 'cost-line', formatCount(reward.cost)
        + (reward.currency === 'hintPoints' ? ' puntos de pista' : ' pts')))
      if (reward.kind === 'consumable') {
        const stock = model.wallet.consumables[reward.consumable]
        article.append(el('p', 'muted-line', 'Guardadas: ' + stock + ' de ' + reward.maxStack))
      }
      if (owned && reward.kind === 'title') {
        const equipped = model.wallet.equippedTitle === reward.id
        const button = el('button', 'btn outlined button secondary', equipped ? 'Quitar título' : 'Equipar')
        button.type = 'button'
        button.dataset.act = equipped ? 'clear' : 'equip'
        button.dataset.id = reward.id
        button.disabled = busy
        article.append(button)
      } else if (owned && reward.kind === 'guide') {
        const button = el('button', 'btn outlined button secondary', 'Abrir Guía PRO')
        button.type = 'button'
        button.dataset.act = 'guide'
        button.dataset.id = reward.id
        article.append(button)
      } else if (owned) {
        article.append(el('p', 'owned-line', 'Conseguida'))
      } else {
        const outcome = redeemReward(model.wallet, reward.id, here)
        const button = el('button', 'btn filled button primary', 'Canjear')
        button.type = 'button'
        button.dataset.act = 'redeem'
        button.dataset.id = reward.id
        button.disabled = busy || !outcome.ok
        article.append(button)
        if (!outcome.ok) article.append(el('p', 'muted-line', reasonText(outcome.error)))
      }
      return article
    }

    content.addEventListener('click', async event => {
      const button = event.target.closest('button[data-act]')
      if (!button || busy) return
      const { act, id } = button.dataset
      if (act === 'guide') {
        if (ownsGuide(model.wallet)) openGuide()
        return
      }
      focusId = id
      if (act === 'equip' || act === 'clear') {
        const outcome = equipTitle(model.wallet, act === 'clear' ? '' : id)
        if (!outcome.ok) return
        status = act === 'clear' ? 'Título quitado. Los puntos no cambian.' : 'Título equipado. Los puntos no cambian.'
        await commit(outcome.wallet)
        return
      }
      if (id === 'pista') {
        busy = true
        paint()
        const outcome = await ctx.account.buyHint(model.view.hintPoints)
        if (ctx.isCurrent?.() === false) return
        model = composeAccount(summary, model.tasks, outcome.wallet, model.profile)
        status = outcome.ok ? 'Comodín de pista guardado en la mochila.' : reasonText(outcome.error)
        busy = false
        paint()
        return
      }
      const outcome = redeemReward(model.wallet, id, situation())
      if (!outcome.ok) return
      status = 'Canje guardado. Sigues en el nivel ' + model.view.level.level + ' con ' + formatCount(model.view.stars) + ' estrellas totales.'
      await commit(outcome.wallet)
    })

    async function commit(nextWallet) {
      busy = true
      paint()
      const saved = await ctx.account.saveWallet(nextWallet)
      model = composeAccount(summary, model.tasks, saved.wallet, model.profile)
      busy = false
      paint()
      publishStanding(ctx, model)
    }

    paint()
    trackPresence(ctx.account, ctx.stored.presence)
    publishStanding(ctx, model)
  }
})
