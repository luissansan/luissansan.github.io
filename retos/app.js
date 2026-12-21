import { composeAccount, loadSummary, publishStanding } from '../account-store.js?v=salida-libre'
import { openPage } from '../boot.js?v=salida-libre'
import { trackPresence } from '../presence-client.js'
import { el, meter, pageHero } from '../present.js?v=barra-v2'
import { formatCount } from '../progress.js?v=salida-libre'
import { TASKS, claimTask, taskReason, taskSnapshot } from '../tasks.js'

const get = id => document.getElementById(id)

openPage({
  vista: 'retos',
  get,
  conceal() { get('content').hidden = true },
  async run(ctx) {
    const summary = await loadSummary(ctx)
    let model = composeAccount(summary, ctx.stored.tasks, ctx.stored.wallet, ctx.stored.profile)
    let busy = false
    let status = ''
    const content = get('content')

    function rewardText(task) {
      const parts = []
      if (task.xp) parts.push('+' + formatCount(task.xp) + ' XP')
      if (task.stars) parts.push('+' + task.stars + ' ★')
      return parts.join(' · ') || 'Sin puntos extra'
    }

    function paint() {
      const view = model.view
      const snap = taskSnapshot(model.tasks, summary.levels)
      content.replaceChildren(pageHero(
        'TAREAS Y RETOS',
        'Lista de aula',
        'Los retos ligados siguen tu progreso en Diagramas de flujo. Las tareas se marcan una sola vez.'
      ))
      if (ctx.account.notice) content.append(el('p', 'cloud-notice', ctx.account.notice))
      const balance = el('section', 'balance card-panel')
      balance.dataset.level = String(view.level.level)
      balance.dataset.stars = String(view.stars)
      balance.dataset.xp = String(view.xp)
      const meters = el('div', 'meter-row')
      meters.append(meter('XP total', formatCount(view.xp), 'XP', 'xp'))
      meters.append(meter('Estrellas totales', formatCount(view.stars), '★', 'stars'))
      meters.append(meter('Nivel', String(view.level.level), '', 'level'))
      balance.append(meters)
      balance.append(el('p', 'muted-line', snap.ready + ' listas para reclamar · ' + snap.claimed + ' reclamadas'))
      if (status) {
        const live = el('p', 'shop-status', status)
        live.setAttribute('role', 'status')
        balance.append(live)
      }
      content.append(balance)
      const linked = el('section', 'shop-group')
      linked.append(el('h2', '', 'Retos del circuito'), el('p', 'muted-line', 'Se desbloquean solos cuando superas el reto en el juego.'))
      const linkedGrid = el('div', 'shop-grid')
      const manual = el('section', 'shop-group')
      manual.append(el('h2', '', 'Tareas del cuaderno'), el('p', 'muted-line', 'Márcalas solo cuando las hayas hecho de verdad.'))
      const manualGrid = el('div', 'shop-grid')
      for (const task of TASKS) {
        const grid = task.kind === 'linked' ? linkedGrid : manualGrid
        grid.append(taskCard(task))
      }
      linked.append(linkedGrid)
      manual.append(manualGrid)
      content.append(linked, manual)
      content.hidden = false
      get('gate').hidden = true
    }

    function taskCard(task) {
      const claimed = model.tasks.claimed.includes(task.id)
      const probe = claimTask(model.tasks, task.id, summary.levels)
      const article = el('article', 'shop-card card-panel')
      article.append(el('p', 'eyebrow', task.kind === 'linked' ? 'RETO' : 'TAREA'))
      article.append(el('h3', '', task.title))
      article.append(el('p', '', task.detail))
      article.append(el('p', 'cost-line', rewardText(task)))
      if (claimed) {
        article.append(el('p', 'owned-line', 'Reclamada'))
      } else {
        const button = el('button', 'btn filled button primary', task.kind === 'linked' ? 'Reclamar' : 'Marcar como hecha')
        button.type = 'button'
        button.dataset.act = 'claim'
        button.dataset.id = task.id
        button.disabled = busy || !probe.ok
        article.append(button)
        if (!probe.ok) article.append(el('p', 'muted-line', taskReason(probe.error)))
      }
      return article
    }

    content.addEventListener('click', async event => {
      const button = event.target.closest('button[data-act="claim"]')
      if (!button || busy) return
      const outcome = claimTask(model.tasks, button.dataset.id, summary.levels)
      if (!outcome.ok) {
        status = taskReason(outcome.error)
        paint()
        return
      }
      busy = true
      paint()
      const saved = await ctx.account.saveTasks(outcome.state)
      model = composeAccount(summary, saved.tasks, model.wallet, model.profile)
      busy = false
      status = 'Añadido a tu XP y a tus estrellas totales. Reclamar otra vez no da más.'
      paint()
      publishStanding(ctx, model)
    })

    paint()
    trackPresence(ctx.account, ctx.stored.presence)
    publishStanding(ctx, model)
  }
})
