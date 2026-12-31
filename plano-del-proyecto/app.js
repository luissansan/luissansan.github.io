import { composeAccount, loadSummary, publishStanding, saveExtraCompletion } from '../account-store.js?v=plano-proyecto'
import { openPage } from '../boot.js?v=plano-proyecto'
import { el } from '../present.js?v=barra-v3'
import { HINT_POINTS_PER_EXTRA_CHALLENGE, PLANO_PROYECTO } from '../progress.js?v=plano-proyecto'
import { availableHintPoints, HINT_COST, reasonText } from '../rewards.js?v=salida-libre'
import { createBoard } from './board.js?v=plano-guia'
import { referenceDesign, reviewHint, simulateDesign } from './engine.js?v=plano-guia'
import { levels } from './levels.js?v=plano-guia'
import { createStage } from './stage.js?v=plano-guia'

const get = id => document.getElementById(id)
const game = get('plano-game')
const result = get('plano-result')
const demoTitle = get('plano-demo-title')
const stage = createStage({
  stage: get('plano-stage'), caption: get('plano-caption'), sprites: get('plano-sprites'),
  step: get('plano-step'), readout: get('plano-readout')
})
const board = createBoard({
  cardsHost: get('plano-cards'), objectsHost: get('plano-objects'), selectionHost: get('plano-selection'),
  slotsHost: get('plano-slots'), countHost: get('plano-count'),
  onEdit() {
    pending = false
    say('')
    controls()
  }
})

let context
let marks
let wallet
let earnedHints
let active
let designs
let advanced
let timer
let testing = false
let busy = false
let pending = false

function say(text, tone = '') {
  result.textContent = text
  result.dataset.tone = tone
}

function controls() {
  const count = Object.keys(marks).length
  const level = levels[active]
  const balance = availableHintPoints(earnedHints, wallet)
  const stock = wallet.consumables.hint
  const revealed = advanced.has(level.id)
  const locked = busy || testing
  get('plano-editor').disabled = locked
  board.lock(locked)
  get('plano-test').disabled = locked
  get('plano-example').disabled = locked
  get('plano-free').disabled = locked
  get('plano-advanced').textContent = revealed ? 'Ver pista avanzada'
    : stock ? 'Comodín de pista · ' + stock : 'Canjear pista avanzada · ' + HINT_COST
  get('plano-advanced').disabled = locked || (!revealed && !stock && balance < HINT_COST)
  get('plano-balance').textContent = balance + ' puntos de pista'
  get('plano-save').hidden = !pending || locked
  get('plano-next').hidden = locked || !marks[level.id] || active + 1 >= levels.length
  for (const [index, item] of [...get('plano-route').children].entries()) item.firstElementChild.disabled = locked || index > count
}

function paintRoute() {
  const count = Object.keys(marks).length
  get('plano-progress').textContent = count + ' / ' + levels.length + ' retos · ' + count + ' / ' + PLANO_PROYECTO.maxStars + ' ★'
  get('plano-route').replaceChildren(...levels.map((level, index) => {
    const item = el('li')
    const button = el('button', '', String(index + 1))
    button.type = 'button'
    button.dataset.level = level.id
    button.setAttribute('aria-label', 'Reto ' + (index + 1) + ' · ' + level.title + (marks[level.id] ? ' · superado' : ''))
    if (marks[level.id]) button.append(el('span', '', ' ★'))
    if (active === index) button.setAttribute('aria-current', 'step')
    button.onclick = () => openLevel(index, true)
    item.append(button)
    return item
  }))
}

function paintAnimation(frames, title, then) {
  clearTimeout(timer)
  demoTitle.textContent = title
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  let frame = reduced ? frames.length - 1 : 0
  function next() {
    stage(frames[frame], frame, frames.length)
    if (++frame < frames.length) timer = setTimeout(next, 480)
    else then?.()
  }
  next()
}

function showExample() {
  const level = levels[active]
  paintAnimation(simulateDesign(level, referenceDesign(level)).frames, 'Así debe quedar')
}

function openLevel(index, focus) {
  if (busy || testing || index >= levels.length || index > Object.keys(marks).length) return
  active = index
  pending = false
  const level = levels[index]
  designs[index] ??= {}
  get('plano-title').textContent = level.title
  get('plano-skill').textContent = level.skill
  get('plano-brief').textContent = level.brief
  const tutorial = get('plano-tutorial')
  tutorial.hidden = index !== 0
  tutorial.open = index === 0 && !marks[level.id]
  get('plano-hint').hidden = true
  say('')
  board.mount(level, designs[index])
  paintRoute()
  controls()
  showExample()
  if (focus) get('plano-title').focus()
}

async function save() {
  if (!pending || busy) return
  const ctx = context
  const id = levels[active].id
  const previous = Object.keys(marks).length
  busy = true
  controls()
  say('Guardando el reto…')
  try {
    const saved = await saveExtraCompletion(ctx, PLANO_PROYECTO, id)
    if (context !== ctx || ctx.isCurrent?.() === false) return
    if (saved[id] !== 1) throw new Error('El reto no se guardó')
    marks = saved
    pending = false
    const points = Math.max(0, Object.keys(saved).length - previous) * HINT_POINTS_PER_EXTRA_CHALLENGE
    earnedHints += points
    say('Diseño superado · ★' + (points ? ' · +' + points + ' puntos de pista.' : ' · Ya estaba guardado.'), 'good')
    paintRoute()
    if (!ctx.preview && points) {
      const summary = await loadSummary(ctx).catch(() => null)
      if (summary && context === ctx && ctx.isCurrent?.() !== false) {
        earnedHints = summary.hintPoints
        await publishStanding(ctx, composeAccount(summary, ctx.stored.tasks, wallet, ctx.stored.profile))
      }
    }
  } catch {
    if (context !== ctx || ctx.isCurrent?.() === false) return
    say('El diseño funciona. No se pudo guardar el reto. Puedes volver a intentarlo.', 'bad')
  } finally {
    if (context === ctx && ctx.isCurrent?.() !== false) {
      busy = false
      controls()
    }
  }
}

function tryDesign() {
  if (busy || testing) return
  const level = levels[active]
  const trial = simulateDesign(level, designs[active])
  testing = true
  pending = false
  say('Probando el plano…')
  board.flag()
  controls()
  demoTitle.focus()
  paintAnimation(trial.frames, 'Así funciona tu plano', () => {
    testing = false
    if (trial.success) {
      pending = true
      void save()
      return
    }
    const card = level.cards.find(item => item.id === trial.review[0])
    board.flag(card?.id)
    const message = card ? 'Revisa la tarjeta «' + card.text.replace(/\.$/, '') + '». ' + reviewHint(card, designs[active][card.id])
      : 'La prueba no pudo terminar. Revisa qué acción empieza cada vez que llega un mensaje.'
    say(message, 'bad')
    controls()
  })
}

function showHint(message) {
  const hint = get('plano-hint')
  hint.hidden = false
  hint.textContent = message
}

get('plano-example').onclick = showExample
get('plano-test').onclick = tryDesign
get('plano-save').onclick = save
get('plano-next').onclick = () => openLevel(active + 1, true)
get('plano-free').onclick = () => showHint(levels[active].hint)
get('plano-advanced').onclick = async () => {
  const level = levels[active]
  if (advanced.has(level.id)) return showHint(level.advanced)
  if (busy || testing) return
  const ctx = context
  busy = true
  controls()
  const outcome = await ctx.account.useHint(earnedHints)
  if (context !== ctx || ctx.isCurrent?.() === false) return
  busy = false
  wallet = outcome.wallet
  if (outcome.ok) advanced.add(level.id)
  showHint(outcome.ok ? level.advanced : reasonText(outcome.error))
  controls()
}

openPage({
  vista: PLANO_PROYECTO.preview,
  get,
  conceal() {
    context = undefined
    clearTimeout(timer)
    game.hidden = true
  },
  async run(ctx) {
    const summary = await loadSummary(ctx)
    if (ctx.isCurrent?.() === false) return
    context = ctx
    marks = summary.topicLevels[PLANO_PROYECTO.id]
    wallet = ctx.stored.wallet
    earnedHints = summary.hintPoints
    designs = []
    advanced = new Set()
    testing = false
    busy = false
    if (ctx.preview) {
      document.querySelectorAll('.brand, .header-back').forEach(link => { link.href = '/?vista=panel' })
    }
    game.hidden = false
    get('gate').hidden = true
    openLevel(Math.min(Object.keys(marks).length, levels.length - 1), false)
  }
})
