import { symbols } from './diagramas-de-flujo/levels.js'
import {
  TOPICS, aggregateTopics, formatCount, formatLevelGap, formatTopicScore
} from './progress.js?v=15-retos'
import { isLocalPreview, LOCAL_PANEL_PROGRESS, SESSION_DETAIL, SESSION_LABEL } from './preview.js'

const get = id => document.getElementById(id)

function showAccess(show) {
  for (const node of document.querySelectorAll('.access-only')) node.hidden = !show
}

function conceal() {
  get('dashboard').hidden = true
  showAccess(true)
}

function paint(summary) {
  const { games, stars, xp, level } = summary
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

function reveal(summary) {
  showAccess(false)
  get('gate').hidden = true
  get('dashboard').hidden = false
  get('profile').hidden = false
  paint(summary)
}

get('symbol-list').innerHTML = Object.entries(symbols).map(([type, symbol]) =>
  '<div class="symbol-entry"><span class="shape ' + type + '">' + symbol.name + '</span><span>' + symbol.description + '</span></div>'
).join('')
for (const id of ['guide', 'footer-guide']) get(id).onclick = () => get('symbol-guide').showModal()

if (isLocalPreview('panel')) {
  get('profile').textContent = SESSION_LABEL
  get('profile-detail').textContent = SESSION_DETAIL
  get('profile').onclick = () => get('profile-dialog').showModal()
  get('logout').onclick = () => { location.href = '/' }
  reveal(aggregateTopics(TOPICS, LOCAL_PANEL_PROGRESS))
} else {
  const { startSession } = await import('./gate.js?v=panel')
  startSession({
    get,
    conceal,
    onUser() {},
    async onAuthorized(user, session, isCurrent) {
      const entries = await Promise.all(TOPICS.map(async topic => [topic.id, await session.loadGame(user, topic.id)]))
      if (!isCurrent()) return
      reveal(aggregateTopics(TOPICS, Object.fromEntries(entries)))
    }
  })
}
