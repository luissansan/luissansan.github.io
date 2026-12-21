import { composeAccount, loadSummary, publishStanding } from './account-store.js?v=salida-libre'
import { openPage } from './boot.js?v=salida-libre'
import { symbols } from './diagramas-de-flujo/levels.js'
import { openGuide } from './guide-pro.js'
import { el, meter, portrait } from './present.js?v=barra-v2'
import { trackPresence } from './presence-client.js'
import { EXTRA_STAR_LIMIT, EXTRA_XP_LIMIT, formatCount, formatLevelGap, formatTopicScore, HINT_POINTS_PER_EXTRA_CHALLENGE } from './progress.js?v=salida-libre'
import { ownsGuide } from './rewards.js'
import { taskSnapshot } from './tasks.js'

const get = id => document.getElementById(id)

function showAccess(show) {
  for (const node of document.querySelectorAll('.access-only')) node.hidden = !show
}

function conceal() {
  get('dashboard').hidden = true
  showAccess(true)
}

function paint(view, games, preview) {
  const { stars, xp, level } = view
  const percent = level.ratio >= 1 ? 100 : Math.floor(level.ratio * 100)
  const gap = formatLevelGap(level)
  get('star-total').textContent = formatCount(stars)
  get('xp-total').textContent = formatCount(xp)
  get('level-total').textContent = String(level.level)
  const bar = get('level-bar')
  bar.value = percent
  bar.setAttribute('aria-label', 'Progreso hacia el nivel ' + level.next)
  bar.setAttribute('aria-valuetext', gap)
  get('level-gap').textContent = gap
  get('level-percent').textContent = percent + ' %'
  get('topics').replaceChildren(...games.filter(game => !game.extra).map(game => topicCard(game, false)))
  get('extra-games').replaceChildren(...games.filter(game => game.extra).map(game => topicCard(game, preview)))
  get('extras-limit').textContent = 'Actividad voluntaria. Todos los juegos extra juntos aportan hasta '
    + EXTRA_STAR_LIMIT + ' ★ y ' + EXTRA_XP_LIMIT + ' XP.'
  get('extra-hint-balance').textContent = 'Puntos de pista: ' + formatCount(view.availableHintPoints)
    + ' disponibles · +' + HINT_POINTS_PER_EXTRA_CHALLENGE + ' por reto superado.'
}

function topicCard(game, preview) {
  const link = document.createElement('a')
  link.className = 'topic-card card-panel'
  link.href = preview && game.preview ? game.href + '?vista=' + game.preview : game.href

  const eyebrow = document.createElement('p')
  eyebrow.className = 'eyebrow'
  const beacon = document.createElement('span')
  beacon.className = 'beacon'
  beacon.setAttribute('aria-hidden', 'true')
  eyebrow.append(beacon, document.createTextNode(game.extra ? 'VOLUNTARIO' : 'MINIJUEGO'))

  const title = document.createElement('h3')
  title.textContent = game.title

  const copy = document.createElement('p')
  copy.className = 'topic-copy'
  copy.textContent = game.description

  const meta = document.createElement('p')
  meta.className = 'topic-meta'
  meta.textContent = formatTopicScore(game)

  const enter = document.createElement('span')
  enter.className = 'btn filled button primary topic-enter'
  enter.append('Entrar ')
  const arrow = document.createElement('span')
  arrow.setAttribute('aria-hidden', 'true')
  arrow.textContent = '→'
  enter.append(arrow)

  link.append(eyebrow, title, copy, meta, enter)
  return link
}

function paintAccount(model, account) {
  const { view, wallet, tasks, summary } = model
  const home = get('account-home')
  home.replaceChildren()
  if (account.notice) home.append(el('p', 'cloud-notice', account.notice))

  const economy = el('section', 'economy card-panel')
  const meters = el('div', 'meter-row')
  const points = meter('Puntos disponibles', formatCount(view.availablePoints), 'pts', 'xp')
  points.dataset.available = String(view.availablePoints)
  const stars = meter('Estrellas disponibles', formatCount(view.availableStars), '★', 'stars')
  stars.dataset.availableStars = String(view.availableStars)
  meters.append(points, stars)
  economy.append(meters)

  if (ownsGuide(wallet)) {
    const actions = el('div', 'controls')
    const guide = el('button', 'btn outlined button secondary', 'Abrir Guía PRO')
    guide.type = 'button'
    guide.onclick = () => openGuide()
    actions.append(guide)
    economy.append(actions)
  }

  const hub = el('nav', 'hub')
  hub.setAttribute('aria-label', 'Secciones')
  const ready = taskSnapshot(tasks, summary.levels).ready
  hub.append(
    hubLink('/recompensas/', 'Tienda de recompensas', formatCount(view.availablePoints) + ' pts disponibles'),
    hubLink('/retos/', 'Tareas y retos', ready + (ready === 1 ? ' lista para reclamar' : ' listas para reclamar')),
    hubLink('/ranking/', 'Ranking de la clase', 'Nombre visible, nivel y estrellas')
  )
  home.append(economy, hub)
}

function hubLink(href, title, detail) {
  const link = document.createElement('a')
  link.className = 'hub-card card-panel'
  link.href = href
  link.append(el('h3', '', title), el('p', '', detail))
  return link
}

function reveal(model, account, preview) {
  showAccess(false)
  get('gate').hidden = true
  get('dashboard').hidden = false
  get('profile').hidden = false
  get('session-portrait').replaceChildren(portrait(model.profile, true))
  paint(model.view, model.summary.games, preview)
  paintAccount(model, account)
}

get('symbol-list').innerHTML = Object.entries(symbols).map(([type, symbol]) =>
  '<div class="symbol-entry"><span class="shape ' + type + '">' + symbol.name + '</span><span>' + symbol.description + '</span></div>'
).join('')
for (const id of ['guide', 'footer-guide']) get(id).onclick = () => get('symbol-guide').showModal()

openPage({
  vista: 'panel',
  get,
  conceal,
  async run(ctx) {
    const summary = await loadSummary(ctx)
    const model = composeAccount(summary, ctx.stored.tasks, ctx.stored.wallet, ctx.stored.profile)
    if (ctx.isCurrent && !ctx.isCurrent()) return
    reveal(model, ctx.account, ctx.preview)
    trackPresence(ctx.account, ctx.stored.presence)
    publishStanding(ctx, model)
  }
})
