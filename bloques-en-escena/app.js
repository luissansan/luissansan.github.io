import { composeAccount, loadSummary, publishStanding, saveTopicScore } from '../account-store.js?v=bloques-escena'
import { openPage } from '../boot.js?v=bloques-escena'
import { el } from '../present.js?v=barra-v3'
import { BLOQUES_ESCENA, POINTS_PER_STAR } from '../progress.js?v=bloques-escena'
import { availableHintPoints, HINT_COST, reasonText } from '../rewards.js?v=salida-libre'
import { createEditor } from './editor.js?v=bloques-escena'
import { BLOCKS, createExecution, emptyProgram, initialScene } from './engine.js?v=bloques-escena'
import { levels } from './levels.js?v=bloques-escena'
import { drawScene } from './stage.js?v=bloques-escena'

const get = id => document.getElementById(id)
const game = get('scene-game')
const canvas = get('scene-canvas')
const status = get('scene-status')
const route = get('scene-route')
const editor = createEditor({
  host: get('scene-editor'),
  scriptsHost: get('scene-script-select'),
  stackHost: get('scene-stack'),
  paletteHost: get('scene-palette'),
  countHost: get('scene-count'),
  onEdit() {
    pending = undefined
    say('')
    controls()
  },
  onLimit: message => say(message, 'bad')
})

let context
let marks
let totalHintPoints
let wallet
let active
let drafts
let advanced
let execution
let timer
let animation
let autoplay = false
let busy = false
let pending

function say(text, tone = '') {
  status.textContent = text
  status.dataset.tone = tone
}

function paintRoute(focus = false) {
  const count = Object.keys(marks).length
  const stars = Object.values(marks).reduce((sum, score) => sum + score, 0)
  get('scene-progress').textContent = count + ' / ' + levels.length + ' retos · ' + stars + ' / 30 ★'
  route.replaceChildren(...levels.map((level, index) => {
    const item = el('li')
    const button = el('button', '', String(index + 1))
    const mark = marks[level.id]
    button.type = 'button'
    button.dataset.level = level.id
    button.disabled = busy || index > count
    button.setAttribute('aria-label', 'Reto ' + (index + 1) + ' · ' + level.title + (mark ? ' · ' + mark + ' estrellas' : ''))
    if (mark) button.append(el('span', '', ' ★' + mark))
    if (index === active) button.setAttribute('aria-current', 'step')
    button.onclick = () => openLevel(index, true)
    item.append(button)
    return item
  }))
  if (focus) get('scene-title').focus()
}

function controls() {
  const level = levels[active]
  const balance = availableHintPoints(totalHintPoints, wallet)
  const stock = wallet.consumables.hint
  const revealed = advanced.has(level.id)
  editor.lock(busy || Boolean(execution))
  get('free-hint').disabled = busy
  get('advanced-hint').disabled = busy || Boolean(execution) || (!revealed && !stock && balance < HINT_COST)
  get('advanced-hint').textContent = revealed ? 'Ver pista avanzada'
    : stock ? 'Comodín de pista · ' + stock : 'Canjear pista avanzada · ' + HINT_COST
  get('scene-hint-balance').textContent = balance + ' puntos de pista'
  get('scene-run').disabled = busy || autoplay
  get('scene-stop').disabled = !execution
  get('scene-step').disabled = busy
  get('scene-save').hidden = !pending || busy
  get('scene-next').hidden = busy || !marks[level.id] || active === levels.length - 1
}

function paintScene(state, duration = 0, before = state.actors) {
  cancelAnimationFrame(animation)
  const level = levels[active]
  const moving = Object.values(state.actors).some(actor => {
    const previous = before[actor.id]
    return (actor.x !== previous.x || actor.y !== previous.y) && state.current?.block.op !== 'go'
  })
  if (!moving || !duration || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    drawScene(canvas, level, state)
  } else {
    const start = performance.now()
    const frame = now => {
      const t = Math.min(1, (now - start) / duration)
      const sprites = Object.fromEntries(Object.entries(state.actors).map(([id, actor]) => [id, {
        ...actor, x: before[id].x + (actor.x - before[id].x) * t, y: before[id].y + (actor.y - before[id].y) * t
      }]))
      drawScene(canvas, level, state, sprites)
      if (t < 1) animation = requestAnimationFrame(frame)
    }
    animation = requestAnimationFrame(frame)
  }
  const lines = [
    Object.values(state.actors).map(actor => actor.label + ' (' + Math.round(actor.x) + ', ' + Math.round(actor.y) + ') · ' + actor.direction + '°').join('  |  '),
    'Metas: ' + level.goals.map(goal => goal.actor.toUpperCase() + ' (' + goal.x + ', ' + goal.y + ')').join(' · ')
  ]
  if (level.coins.length) lines.push('Fichas: ' + state.collected.size + ' / ' + level.coins.length)
  if (level.switch) lines.push('Interruptor: ' + (state.switchOn ? 'activado' : 'apagado'))
  if (level.gate) lines.push('Compuerta: ' + (state.gateOpen ? 'abierta' : 'cerrada'))
  if (Object.keys(state.variables).length) lines.push('Variables: ' + Object.entries(state.variables).map(([key, value]) => key + ' = ' + value).join(' · '))
  if (level.messages.length) {
    const log = state.messages.slice(-4).map(({ actor, message }) => actor.toUpperCase() + ' → «' + message + '»')
    lines.push('Mensajes: ' + (log.join(' · ') || 'ninguno'))
  }
  get('scene-monitor').replaceChildren(...lines.map(line => el('p', '', line)))
  const current = state.current
  get('scene-active').textContent = current
    ? 'Paso ' + state.step + ' · ' + state.actors[current.actor].label + ' · ' + BLOCKS[current.block.op].label
    : ''
  editor.highlight(current?.block)
}

function pause() {
  clearTimeout(timer)
  autoplay = false
}

function stop() {
  pause()
  if (execution) paintScene(execution.state)
  execution = undefined
  editor.highlight()
  get('scene-active').textContent = ''
}

function openLevel(index, focus) {
  if (busy || index >= levels.length || index > Object.keys(marks).length) return
  stop()
  active = index
  pending = undefined
  const level = levels[index]
  drafts[index] ??= { scripts: emptyProgram(level), failures: 0 }
  get('scene-kicker').textContent = 'RETO ' + (index + 1) + ' / ' + levels.length
  get('scene-title').textContent = level.title
  get('scene-prompt').textContent = level.prompt
  get('scene-hint').hidden = true
  editor.mount(level, drafts[index].scripts)
  paintScene(initialScene(level))
  say('')
  paintRoute(focus)
  controls()
}

async function saveResult() {
  const ctx = context
  const level = levels[active]
  const rating = pending
  if (!rating || busy) return
  const previous = marks[level.id] ?? 0
  busy = true
  paintRoute()
  controls()
  say('Guardando el resultado…')
  try {
    const levelsSaved = await saveTopicScore(ctx, BLOQUES_ESCENA, level.id, rating.stars)
    if (context !== ctx || ctx.isCurrent?.() === false) return
    marks = levelsSaved
    const saved = marks[level.id] ?? 0
    if (saved < rating.stars) throw new Error('El reto no se guardó')
    pending = undefined
    const xp = Math.max(0, saved - previous) * POINTS_PER_STAR
    const suffix = saved > rating.stars ? ' Mejor marca guardada: ' + '★'.repeat(saved) + '.' : ''
    say('Reto superado · ' + '★'.repeat(rating.stars) + ' · ' + rating.count + ' bloques'
      + (xp ? ' · +' + xp + ' XP.' : '.') + suffix, 'good')
    if (!ctx.preview && saved > previous) {
      const summary = await loadSummary(ctx).catch(() => null)
      if (summary && context === ctx && ctx.isCurrent?.() !== false) {
        const { tasks, profile } = ctx.stored
        await publishStanding(ctx, composeAccount(summary, tasks, wallet, profile))
      }
    }
  } catch {
    if (context !== ctx || ctx.isCurrent?.() === false) return
    say('Objetivo conseguido. No se pudo guardar. Puedes volver a intentarlo.', 'bad')
  } finally {
    if (context === ctx && ctx.isCurrent?.() !== false) {
      busy = false
      paintRoute()
      controls()
    }
  }
}

function tick() {
  const delay = autoplay ? Number(get('scene-speed').value) : 0
  const before = Object.fromEntries(Object.entries(execution.state.actors).map(([id, actor]) => [id, { ...actor }]))
  execution.tick()
  paintScene(execution.state, delay * .75, before)
  if (execution.result) {
    const result = execution.result
    stop()
    if (result.success) {
      pending = result
      void saveResult()
    } else {
      drafts[active].failures++
      say(result.error, 'bad')
      controls()
    }
  } else if (autoplay) {
    timer = setTimeout(tick, delay)
  }
}

function start(auto) {
  if (busy || !editor.validate()) return
  pause()
  if (!execution) {
    const { scripts, failures } = drafts[active]
    execution = createExecution(levels[active], scripts, { failures })
    pending = undefined
    say('')
  }
  autoplay = auto
  controls()
  tick()
}

function showHint(message) {
  const hint = get('scene-hint')
  hint.hidden = false
  hint.textContent = message
}

get('free-hint').onclick = () => showHint(levels[active].hint)
get('advanced-hint').onclick = async () => {
  const level = levels[active]
  if (advanced.has(level.id)) return showHint(level.advanced)
  if (busy) return
  const ctx = context
  busy = true
  paintRoute()
  controls()
  const outcome = await ctx.account.useHint(totalHintPoints)
  if (context !== ctx || ctx.isCurrent?.() === false) return
  busy = false
  wallet = outcome.wallet
  if (outcome.ok) advanced.add(level.id)
  showHint(outcome.ok ? level.advanced : reasonText(outcome.error))
  paintRoute()
  controls()
}
get('scene-run').onclick = () => start(true)
get('scene-step').onclick = () => start(false)
get('scene-stop').onclick = () => {
  stop()
  say('Programa detenido. Puedes editarlo y volver a probar.')
  controls()
}
get('scene-save').onclick = saveResult
get('scene-next').onclick = () => openLevel(active + 1, true)

openPage({
  vista: BLOQUES_ESCENA.preview,
  get,
  conceal() {
    stop()
    cancelAnimationFrame(animation)
    context = undefined
    game.hidden = true
  },
  async run(ctx) {
    const summary = await loadSummary(ctx)
    if (ctx.isCurrent?.() === false) return
    context = ctx
    marks = summary.topicLevels[BLOQUES_ESCENA.id]
    wallet = ctx.stored.wallet
    totalHintPoints = summary.hintPoints
    drafts = []
    advanced = new Set()
    busy = false
    if (ctx.preview) {
      document.querySelectorAll('.brand, .header-back').forEach(link => { link.href = '/?vista=panel' })
    }
    game.hidden = false
    get('gate').hidden = true
    openLevel(Math.min(Object.keys(marks).length, levels.length - 1), false)
  }
})
