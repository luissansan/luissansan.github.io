import { composeAccount, loadSummary, publishStanding } from './account-store.js'
import { openPage } from './boot.js'
import { symbols } from './diagramas-de-flujo/levels.js'
import { openGuide } from './guide-pro.js'
import { el, meter, portrait, titleName } from './present.js'
import { trackPresence } from './presence-client.js'
import { formatCount, formatLevelGap, formatTopicScore } from './progress.js'
import { ownsGuide, rewardById } from './rewards.js'
import { taskSnapshot } from './tasks.js'

const get = id => document.getElementById(id)

function showAccess(show) {
  for (const node of document.querySelectorAll('.access-only')) node.hidden = !show
}

function conceal() {
  get('dashboard').hidden = true
  showAccess(true)
}

function paint(view, games) {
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
  get('topics').replaceChildren(...games.map(topicCard))
}

function topicCard(game) {
  const link = document.createElement('a')
  link.className = 'topic-card card-panel'
  link.href = game.href

  const eyebrow = document.createElement('p')
  eyebrow.className = 'eyebrow'
  const beacon = document.createElement('span')
  beacon.className = 'beacon'
  beacon.setAttribute('aria-hidden', 'true')
  eyebrow.append(beacon, document.createTextNode('MINIJUEGO'))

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
  const { view, wallet, profile, tasks, summary } = model
  const home = get('account-home')
  home.replaceChildren()
  if (account.notice) home.append(el('p', 'cloud-notice', account.notice))

  const economy = el('section', 'economy card-panel')
  economy.append(el('p', 'economy-copy', 'Puntos para la tienda. Estrellas para el perfil. Gastar no baja la XP, las estrellas totales ni el nivel.'))
  const meters = el('div', 'meter-row')
  const points = meter('Puntos disponibles', formatCount(view.availablePoints), 'pts', 'xp')
  points.dataset.available = String(view.availablePoints)
  const stars = meter('Estrellas del perfil', formatCount(view.availableStars), '★', 'stars')
  stars.dataset.availableStars = String(view.availableStars)
  meters.append(points, stars)
  economy.append(meters)

  const identity = el('section', 'identity card-panel bg-' + profile.background)
  identity.append(portrait(profile))
  const copy = el('div', 'identity-copy')
  copy.append(el('p', 'title-chip', titleName(wallet.equippedTitle)))
  const vitrineTitle = el('h2', 'vitrine-title', 'Insignias desbloqueadas')
  const vitrine = el('div', 'vitrine')
  const badges = wallet.owned.filter(id => rewardById(id)?.kind === 'badge')
  if (!badges.length) vitrine.append(el('p', 'muted-line', 'Todavía no has desbloqueado insignias.'))
  for (const id of badges) vitrine.append(el('span', 'reward-chip', rewardById(id).title))
  copy.append(vitrineTitle, vitrine)
  if (ownsGuide(wallet)) {
    const guide = el('button', 'btn outlined button secondary', 'Abrir Guía PRO')
    guide.type = 'button'
    guide.onclick = () => openGuide()
    copy.append(guide)
  }
  identity.append(copy)

  const hub = el('nav', 'hub')
  hub.setAttribute('aria-label', 'Secciones')
  const ready = taskSnapshot(tasks, summary.levels).ready
  hub.append(
    hubLink('/recompensas/', 'Tienda de recompensas', formatCount(view.availablePoints) + ' pts disponibles'),
    hubLink('/retos/', 'Tareas y retos', ready + (ready === 1 ? ' lista para reclamar' : ' listas para reclamar')),
    hubLink('/perfil/', 'Perfil', titleName(wallet.equippedTitle)),
    hubLink('/ranking/', 'Ranking de la clase', 'Nivel y estrellas, sin datos personales')
  )
  home.append(economy, identity, hub)

  const chip = get('equipped-title')
  if (wallet.equippedTitle) {
    chip.hidden = false
    chip.textContent = titleName(wallet.equippedTitle)
  } else {
    chip.hidden = true
    chip.textContent = ''
  }
}

function hubLink(href, title, detail) {
  const link = document.createElement('a')
  link.className = 'hub-card card-panel'
  link.href = href
  link.append(el('h3', '', title), el('p', '', detail))
  return link
}

function reveal(model, account) {
  showAccess(false)
  get('gate').hidden = true
  get('dashboard').hidden = false
  get('profile').hidden = false
  paint(model.view, model.summary.games)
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
    reveal(model, ctx.account)
    trackPresence(ctx.account, ctx.stored.presence)
    publishStanding(ctx, model)
  }
})
