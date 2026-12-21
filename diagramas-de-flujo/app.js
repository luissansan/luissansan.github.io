import { composeAccount, createAccount, loadExtraSummary, loadSummary, publishStanding } from '../account-store.js?v=salida-libre'
import { emptyProfile } from '../cosmetics.js'
import { checkAnswer, exits, normalizeProgress, portName, scoreFor, simulate } from './engine.js?v=salida-libre'
import { firebaseConfig } from '../firebase-config.js'
import { openGuide } from '../guide-pro.js'
import { levels, symbols } from './levels.js?v=salida-libre'
import { installSessionMenu } from '../present.js?v=barra-v2'
import { trackPresence } from '../presence-client.js'
import {
  CHALLENGE_SCALE, FIRST_CHALLENGE, formatCount, pointsForScore, pointsFromLevels
} from '../progress.js?v=salida-libre'
import { isLocalPreview, LOCAL_GAME_PROGRESS, SESSION_DETAIL, SESSION_LABEL } from '../preview.js'
import { accountStanding, consumeConsumable, emptyWallet, HINT_COST, ownsGuide, reasonText } from '../rewards.js?v=salida-libre'
import { emptyTasks, taskBonus } from '../tasks.js'

const get = id => document.getElementById(id)
const mission = get('mission')
const stage = get('workspace')
const gate = get('gate')
const demo = firebaseConfig === null
const teacherLocal = isLocalPreview('docente')
const preview = isLocalPreview('juego') || teacherLocal
const offline = demo || preview
const gameId = 'circuito'
const progressKey = 'circuito-tic-demo-v1'
const constructionStart = levels.findIndex(level => level.builder)
const badgeList = [[1, 'Primer circuito'], [3, 'Fundamentos'], [5, 'Decisiones'], [8, 'Bucles'], [10, 'Circuito maestro'], [15, 'Diseño de algoritmos']]
const lockIcon = '<svg width="12" height="13" viewBox="0 0 16 16" aria-hidden="true"><rect x="3.5" y="7" width="9" height="6.5" rx="1.5" fill="none" stroke="currentColor"/><path d="M5.5 7V5a2.5 2.5 0 015 0v2" fill="none" stroke="currentColor"/></svg>'
let progress = {}
let active = 0
let draft
let selected = ''
let graphMessage = ''
let testRun
let graphObserver
let blockDrag
let paletteDrag
let draggedButton
let session
let player
let account
let saving = false
let authVersion = 0
let wallet = emptyWallet()
let taskState = emptyTasks()
let extraStanding
const revealedHints = new Set()
let profile = emptyProfile()
let teacherPreview = false
let playableCount = levels.length

function applyStored(stored) {
  wallet = stored?.wallet ?? emptyWallet()
  taskState = stored?.tasks ?? emptyTasks()
  profile = stored?.profile ?? emptyProfile()
}

function viewStanding() {
  const bonus = taskBonus(taskState)
  return accountStanding({
    gameXp: pointsFromLevels(progress) + (extraStanding?.xp ?? 0),
    gameStars: Object.values(progress).reduce((sum, score) => sum + score, 0) + (extraStanding?.stars ?? 0),
    taskXp: bonus.xp,
    taskStars: bonus.stars,
    spentPoints: wallet.spentPoints,
    spentStars: profile.spentStars,
    hintPoints: extraStanding?.hintPoints,
    spentHintPoints: wallet.spentHintPoints
  })
}

async function syncRank() {
  if (!account || !session || !player) return
  const version = authVersion
  const ctx = { account, session, user: player }
  const summary = await loadSummary(ctx).catch(() => null)
  if (!summary || version !== authVersion) return
  await publishStanding(ctx, composeAccount(summary, taskState, wallet, profile))
}

function takeConsumable(key) {
  const outcome = consumeConsumable(wallet, key)
  if (!outcome.ok) return false
  wallet = outcome.wallet
  account?.saveWallet(wallet)
  return true
}

function newDraft() {
  const level = levels[active]
  draft = {
    answer: level.kind === 'graph' ? { ...level.initial } : [],
    positions: {},
    mistakes: 0, feedback: null, solved: false, shieldUsed: false
  }
  selected = ''
  graphMessage = ''
  testRun = undefined
}

function readDemo() {
  try {
    return normalizeProgress(JSON.parse(localStorage.getItem(progressKey) ?? '{}'), levels.length)
  } catch {
    return {}
  }
}

function begin(saved, access = { constructionOpen: true, teacherPreview: false }) {
  progress = normalizeProgress(saved, levels.length)
  teacherPreview = access.teacherPreview
  playableCount = teacherPreview || access.constructionOpen ? levels.length : constructionStart
  active = Math.min(Object.keys(progress).length, playableCount - 1)
  newDraft()
  stage.hidden = false
  gate.hidden = true
  get('profile').hidden = demo && !preview
  saving = false
  render()
}

function levelAvailable(index, completed) {
  return Number.isInteger(index) && index >= 0 && index < playableCount && (teacherPreview || index <= completed)
}

function render(focus) {
  const completed = Object.keys(progress).length
  const stars = Object.values(progress).reduce((sum, score) => sum + score, 0)
  get('level-progress').textContent = completed + ' / ' + levels.length
  get('progress-bar').max = levels.length
  get('progress-bar').value = completed
  const view = viewStanding()
  const note = get('economy-note')
  if (account?.degraded && !preview) {
    note.hidden = false
    note.textContent = account.notice
  } else {
    note.hidden = true
  }
  get('construction-note').hidden = playableCount === levels.length
  const mode = teacherPreview
    ? 'Modo docente · pruebas sin guardar'
    : offline && !preview ? 'Modo demo · progreso en este navegador' : 'Sesión del aula · progreso en tu cuenta'
  get('stats').innerHTML = '<div class="mode"><span class="mode-dot"></span>' +
    mode +
    '</div><div class="stat-points"><span>★ ' + stars + ' / ' + (levels.length * 3) + '</span><span>' +
    formatCount(pointsFromLevels(progress)) + ' XP</span><span class="point-available">' +
    formatCount(view.availablePoints) + ' disponibles</span></div>'
  get('badges').innerHTML = '<h2 id="badges-title">Insignias</h2><div class="badge-list">' + badgeList.map(([at, name]) =>
    '<span class="badge ' + (at <= completed ? 'earned' : '') + '"><span aria-hidden="true">' +
    (at <= completed ? '✦' : '◇') + '</span><span class="sr-only">' + (at <= completed ? 'Ganada: ' : 'Por ganar: ') + '</span>' + name + '</span>'
  ).join('') + '</div>'
  get('level-map').innerHTML = levels.map((level, index) => {
    const score = progress['l' + (index + 1)]
    const available = levelAvailable(index, completed)
    const label = index >= playableCount ? ', en revisión docente' : score ? ', ' + score + ' estrellas' : available ? '' : ', bloqueado'
    const heading = level.stage !== levels[index - 1]?.stage ? '<h3 class="stage">' + level.stage + '</h3>' : ''
    return heading + '<button type="button" data-level="' + index + '" class="level-link"' +
      (index === active ? ' aria-current="step"' : '') + (available ? '' : ' disabled') +
      ' aria-label="Nivel ' + (index + 1) + ', ' + level.title + label + '">' +
      '<span class="level-number" aria-hidden="true">' + formatNumber(index + 1) + '</span><span class="level-name">' + level.title +
      '</span><span class="level-state' + (score ? ' earned' : '') + '" aria-hidden="true">' +
      (score ? '★'.repeat(score) : available ? '›' : lockIcon) + '</span></button>'
  }).join('')
  const map = get('level-map')
  const current = map.querySelector('[aria-current="step"]')
  if (current && map.scrollWidth > map.clientWidth) {
    map.scrollLeft += current.getBoundingClientRect().left - map.getBoundingClientRect().left - (map.clientWidth - current.offsetWidth) / 2
  }
  renderMission(focus)
}

function formatNumber(number) {
  return String(number).padStart(2, '0')
}

function pointMarkup() {
  const row = CHALLENGE_SCALE[active]
  const earned = pointsForScore(progress[row.id] ?? 0)
  const view = viewStanding()
  const scale = CHALLENGE_SCALE.map(item =>
    '<li>Reto ' + item.index + ' · ' + item.title + ': hasta ' + formatCount(item.maxPoints) + ' pts</li>'
  ).join('')
  return '<div class="point-line"><span class="point-earned">Este reto: ' + formatCount(earned) + ' / ' +
    formatCount(row.maxPoints) + ' pts</span><span class="point-gained">Ganados: ' + formatCount(view.xp) +
    ' pts</span><span class="point-available">Disponibles: ' + formatCount(view.availablePoints) +
    ' pts</span><span id="hint-balance">Puntos de pista: ' + formatCount(view.availableHintPoints) +
    '</span><span>Comodines: ' + wallet.consumables.hint + '</span><span>Escudos: ' +
    wallet.consumables.shield + '</span></div><details class="scale-details"><summary>Escala de los ' + CHALLENGE_SCALE.length + ' retos</summary><ol>' +
    scale + '</ol><p>El reto 1, ' + FIRST_CHALLENGE.title + ', otorga ' + FIRST_CHALLENGE.pointsPerStar +
    ' pts por estrella y hasta ' + formatCount(FIRST_CHALLENGE.maxPoints) + ' pts.</p></details>'
}

function renderMission(focus) {
  const previousScroll = mission.querySelector('.graph-scroll')?.scrollLeft ?? 0
  clearPaletteDrag()
  blockDrag = undefined
  graphObserver?.disconnect()
  const level = levels[active]
  const activity = {
    order: () => sequenceBoard(level),
    symbols: () => symbolBoard(level),
    trace: () => graphBoard(level, false) + traceAnswers(level),
    graph: () => graphBoard(level, true)
  }[level.kind]()
  const feedback = draft.feedback
  const savedHint = revealedHints.has(active)
  const stock = wallet.consumables.hint
  const canUseHint = savedHint || stock > 0 || viewStanding().availableHintPoints >= HINT_COST
  const hintLabel = savedHint ? 'Ver pista avanzada' : stock > 0
    ? 'Comodín de pista · ' + stock : 'Canjear pista avanzada · ' + HINT_COST + ' puntos de pista'
  const lastPlayable = active === playableCount - 1
  const finalButton = teacherPreview ? 'Último nivel ✓' : playableCount < levels.length ? 'Retos disponibles completados ✓' : 'Ruta completada ✓'
  mission.classList.toggle('is-builder', Boolean(level.builder))
  const instruction = level.instruction ? '<p class="instruction">' + level.instruction + '</p>' : ''
  mission.innerHTML =
    '<p class="mission-meta"><span>Nivel ' + formatNumber(active + 1) + '</span><span>' + level.topic + '</span></p>' +
    '<h2 id="mission-title" tabindex="-1">' + level.title + '</h2>' + pointMarkup() +
    '<p class="mission-copy">' + level.mission +
    '</p>' + instruction + activity +
    '<div class="controls">' +
    '<button type="button" class="btn outlined button secondary" data-act="hint"' + (saving || draft.solved ? ' disabled' : '') + '><span aria-hidden="true">◇</span> Pista</button>' +
    '<button type="button" class="btn outlined button secondary" data-act="wild"' +
    (saving || draft.solved || !canUseHint ? ' disabled' : '') + '>' + hintLabel + '</button>' +
    (ownsGuide(wallet) ? '<button type="button" class="btn outlined button secondary" data-act="guide">Guía PRO</button>' : '') +
    (draft.solved ? '' : '<button type="button" class="btn outlined button secondary" data-act="restart"' +
      (saving ? ' disabled' : '') + '>Reiniciar</button>') +
    '<button type="button" class="btn filled button primary" data-act="' + (draft.solved ? 'next' : 'check') + '"' +
    (saving || (draft.solved && lastPlayable) ? ' disabled' : '') + '>' +
    (saving ? 'Guardando…' : draft.solved ? (lastPlayable ? finalButton : 'Siguiente nivel →') : 'Comprobar →') +
    '</button></div><div class="feedback' + (feedback ? ' ' + feedback.style : '') + '" id="feedback" tabindex="-1" role="status"></div>'
  if (feedback) {
    const region = get('feedback')
    if (feedback.title) {
      const title = document.createElement('strong')
      title.textContent = feedback.title
      region.append(title)
    }
    const detail = document.createElement('p')
    detail.textContent = feedback.message
    region.append(detail)
  }
  const graph = mission.querySelector('.graph-canvas')
  if (graph) {
    graph.parentElement.scrollLeft = previousScroll
    const edges = level.kind === 'trace' ? level.edges : draft.answer
    const renderGraph = () => {
      for (const [id, position] of Object.entries(draft.positions)) {
        positionBlock(graph, graph.querySelector('[data-id="' + id + '"]'), position)
      }
      drawGraph(graph, level, edges)
    }
    renderGraph()
    graphObserver = new ResizeObserver(renderGraph)
    graphObserver.observe(graph)
  }
  if (focus === 'heading') {
    get('mission-title').focus()
  } else if (focus === 'feedback') {
    get('feedback').focus({ preventScroll: true })
  } else if (focus) {
    let target = mission.querySelector(focus)
    if (!target && level.kind === 'order') target = mission.querySelector('.tiles button')
    target?.focus({ preventScroll: true })
  }
}

function sequenceBoard(level) {
  const cards = level.cards
  const disabled = draft.solved || saving ? ' disabled' : ''
  const slots = cards.map((_, index) => {
    const card = cards.find(item => item.id === draft.answer[index])
    return '<div class="slot">' + (card
      ? '<button type="button" data-act="unplace" data-key="' + card.id + '" class="shape placed ' + card.type +
        '" aria-label="Quitar ' + card.text + ' de la posición ' + (index + 1) + '"' + disabled + '>' + card.text + '</button>'
      : '<span aria-label="Posición ' + (index + 1) + ' vacía">' + formatNumber(index + 1) + '</span>') + '</div>'
  }).join('')
  const tray = cards.map(card => draft.answer.includes(card.id)
    ? '<span aria-hidden="true" class="tile-placeholder"></span>'
    : '<button type="button" class="shape tile ' + card.type + '" data-act="place" data-key="' + card.id + '"' + disabled + '>' + card.text + '</button>'
  ).join('')
  return '<div class="board sequence-board"><p class="board-label">Tu diagrama</p><div class="sequence">' + slots +
    '</div></div><div class="tile-tray"><p class="board-label">Bloques disponibles</p><div class="tiles">' + tray + '</div></div>'
}

function choice(index, label, options) {
  const disabled = draft.solved || saving ? ' disabled' : ''
  return '<div class="field-row"><label for="field-' + index + '">' + label + '</label><select class="browser-default" data-field="' + index +
    '" id="field-' + index + '"' + disabled + '><option value="">Elige una opción</option>' +
    options.map(([value, name]) => '<option value="' + value + '"' + (draft.answer[index] === value ? ' selected' : '') +
    '>' + name + '</option>').join('') + '</select></div>'
}

function symbolBoard(level) {
  const options = Object.entries(symbols).map(([id, symbol]) => [id, symbol.name])
  return '<div class="board field-list">' + level.cards.map((card, index) => choice(index, card.text, options)).join('') + '</div>'
}

function traceAnswers(level) {
  return '<div class="field-list trace-answers">' + level.questions.map((question, index) =>
    choice(index, question.prompt, question.options.map((text, option) => [option, text]))
  ).join('') + '</div>'
}

function blockPalette(level) {
  const available = level.nodes.filter(node => !Object.hasOwn(draft.positions, node.id))
  const blocks = available.map(node =>
    '<button type="button" class="palette-block shape ' + node.type + '" data-act="add-block" data-key="' + node.id +
    '" aria-label="Colocar ' + node.text + '"' + (saving || draft.solved ? ' disabled' : '') + '>' + node.text + '</button>'
  ).join('')
  return '<aside class="block-palette" aria-labelledby="block-palette-title">' +
    '<h3 class="board-label" id="block-palette-title">Bloques disponibles</h3>' +
    '<div class="palette-blocks">' + (blocks || '<p>Todos los bloques están en el tablero.</p>') + '</div></aside>'
}

function graphBoard(level, interactive) {
  const disabled = draft.solved || saving
  const nodes = level.builder ? level.nodes.filter(node => Object.hasOwn(draft.positions, node.id)) : level.nodes
  const view = nodes.map(node => {
    const face = interactive
      ? '<button type="button" class="node-face shape ' + node.type + (selected ? ' available' : '') +
        '" data-act="node" data-key="' + node.id + '" aria-describedby="graph-move-instruction" aria-label="' +
        (selected ? 'Conectar a: ' : 'Bloque: ') + node.text + '"' + (saving ? ' disabled' : '') + '>' + node.text + '</button>'
      : '<span class="node-face shape ' + node.type + '">' + node.text + '</span>'
    const ports = interactive ? '<div class="ports">' + exits(node).map(port => {
      const branch = port.split(':')[1]
      const target = level.nodes.find(item => item.id === draft.answer[port])?.text
      const label = branch === 'yes' ? 'Sí' : branch === 'no' ? 'No' : '↗'
      const name = portName(level, port)
      return '<button type="button" class="port' + (branch === 'no' ? ' negative' : '') + (target ? ' connected' : '') +
        '" data-act="port" data-key="' + port + '" aria-pressed="' + (selected === port) +
        '" aria-label="Seleccionar ' + name + (target ? ', conectada a ' + target : '') +
        '" title="' + name + (target ? ' → ' + target : '') + '"' + (disabled ? ' disabled' : '') + '>' + label + '</button>'
    }).join('') + '</div>' : ''
    const remove = level.builder && !disabled
      ? '<button type="button" class="remove-block" data-act="return-block" data-key="' + node.id +
        '" aria-label="Devolver ' + node.text + ' al menú" title="Devolver al menú">×</button>'
      : ''
    return '<div class="graph-node ' + node.id + '-node' + (testRun?.visited.includes(node.id) ? ' traced' : '') +
      '" data-id="' + node.id + '"' + (level.builder ? '' : ' style="left:' + node.x + '%;top:' + node.y + '%"') +
      '>' + face + ports + remove + '</div>'
  }).join('')
  let status = ''
  if (interactive) {
    const selectedName = selected ? 'Seleccionada ' + portName(level, selected) + '. Pulsa el bloque de destino.' : ''
    const availableCases = level.samples.map((item, index) => '<button class="btn tonal button" type="button" data-act="test" data-key="' + index +
      '"' + (saving ? ' disabled' : '') + '>Probar ' + (item.label ?? caseLabel(item.input, index)) + '</button>').join('')
    status = '<div class="graph-feedback"><p role="status">' + (graphMessage || selectedName || 'Pulsa ↗, Sí o No para elegir una salida.') +
      '</p>' + (selected ? '<button class="btn-flat text-button" type="button" data-act="disconnect">Quitar flecha</button><button class="btn-flat text-button" type="button" data-act="cancel">Cancelar</button>' : '') +
      (level.builder ? '' : '<button class="btn-flat text-button" type="button" data-act="restore-layout"' +
      (Object.keys(draft.positions).length && !saving ? '' : ' hidden') + '>Restaurar posiciones</button>') +
      '</div><div class="test-cases" aria-label="Casos de prueba">' + availableCases + '</div>' + (testRun ? testResult(level) : '')
  }
  const accessibleRoute = interactive ? '' : '<ul class="sr-only" aria-label="Flechas del diagrama">' +
    Object.entries(level.edges).map(([port, id]) => '<li>Desde ' + portName(level, port) + ' hacia ' +
      level.nodes.find(node => node.id === id).text + '</li>').join('') + '</ul>'
  const help = level.builder
    ? 'Arrastra los bloques del menú al tablero o pulsa uno para colocarlo. Conéctalos pulsando una salida y el bloque de destino. Pulsa × para devolver un bloque al menú.'
    : 'Arrastra un bloque para moverlo. Con el teclado, selecciónalo con Tab y usa las flechas.'
  const movementHelp = interactive ? '<p class="instruction graph-move-instruction" id="graph-move-instruction">' + help +
    (draft.solved ? '' : ' Pulsa una flecha del diagrama para quitarla.') + '</p>' : ''
  const empty = level.builder && !view ? '<p class="empty-board" aria-hidden="true">Suelta aquí los bloques</p>' : ''
  const board = '<div class="board graph-board"><div class="graph-scroll" tabindex="0" aria-label="Diagrama desplazable"><div class="graph-canvas" style="height:' +
    (level.height ?? 365) + 'px"><svg class="graph-svg" aria-hidden="true"></svg>' + empty + view + '</div></div></div>'
  return movementHelp + (level.builder ? '<div class="builder-layout">' + blockPalette(level) + board + '</div>' : board) +
    accessibleRoute + status
}

function caseLabel(input, index) {
  const data = Object.entries(input).map(([key, value]) => key + ' = ' + formatInput(value)).join(', ')
  return data || 'caso ' + (index + 1)
}

function formatInput(value) {
  if (Array.isArray(value)) return '[' + value.map(formatInput).join(', ') + ']'
  if (typeof value === 'boolean') return value ? 'sí' : 'no'
  return String(value)
}

function testResult(level) {
  let result
  if (testRun.status === 'invalid') result = 'El recorrido ha llegado a «' + (level.nodes.find(node => node.id === testRun.port)?.text ?? testRun.port) + '» sin haber leído una solicitud. Revisa el orden de las flechas.'
  else if (testRun.status === 'loop') result = 'El recorrido se ha detenido tras 80 pasos. Revisa el retorno y la condición del bucle.'
  else if (testRun.status === 'incomplete') result = 'El recorrido se detuvo en ' + portName(level, testRun.port) + '.'
  else {
    const formatOutput = values => values.length ? values.join(', ') : 'sin salida'
    const correct = testRun.output.length === testRun.expected.length &&
      testRun.output.every((value, index) => value === testRun.expected[index])
    result = 'Salida: ' + formatOutput(testRun.output) + ' · Esperada: ' + formatOutput(testRun.expected) + (correct ? ' ✓' : '')
  }
  const route = testRun.visited.slice(0, 20).map(id => level.nodes.find(node => node.id === id).text)
  if (testRun.visited.length > route.length) route.push('…')
  const input = testRun.named ? '<p>' + caseLabel(testRun.input) + '</p>' : ''
  return '<div class="test-run"><p role="status">' + result + '</p><details><summary>Ver recorrido</summary>' + input + '<p>' + route.join(' → ') + '</p></details></div>'
}

function drawGraph(canvas, level, edges) {
  const svg = canvas.querySelector('svg')
  const bounds = canvas.getBoundingClientRect()
  if (!bounds.width || !bounds.height) return
  const arrow = (id, color) => '<marker id="' + id + '" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8Z" fill="' + color + '"/></marker>'
  svg.innerHTML = '<defs>' + arrow('arrow-positive', 'var(--wire-positive)') + arrow('arrow-negative', 'var(--wire-negative)') + '</defs>'
  const editable = level.kind === 'graph' && !draft.solved && !saving
  const frames = new Map([...canvas.querySelectorAll('.graph-node')].map(wrapper => {
    const rect = wrapper.querySelector('.shape').getBoundingClientRect()
    return [wrapper.dataset.id, {
      x: rect.left + rect.width / 2 - bounds.left, y: rect.top + rect.height / 2 - bounds.top,
      w: rect.width / 2, h: rect.height / 2
    }]
  }))
  for (const [port, targetId] of Object.entries(edges)) {
    const [sourceId, branch] = port.split(':')
    const source = frames.get(sourceId)
    const target = frames.get(targetId)
    if (!source || !target) continue
    const moved = level.kind === 'graph' && (draft.positions[sourceId] || draft.positions[targetId])
    const route = moved ? null : level.routes?.[port + '>' + targetId] ?? (level.edges[port] === targetId ? level.routes?.[port] : null)
    const bends = (route ?? []).map(([x, y]) => ({ x: x * bounds.width / 100, y: y * bounds.height / 100 }))
    const gap = target.y - target.h - source.y - source.h
    if (level.builder && target.y < source.y - 65 && Math.abs(target.x - source.x) < 30) {
      const offset = Math.max(source.w, target.w) + 32
      const x = source.x > bounds.width / 2 ? Math.max(10, source.x - offset) : Math.min(bounds.width - 10, source.x + offset)
      bends.push({ x, y: source.y }, { x, y: target.y })
    }
    // Leave room to click short vertical arrows below their source buttons.
    if (level.kind === 'graph' && !bends.length && target.y > source.y &&
      Math.abs(target.x - source.x) < 20 && gap < 45) {
      const offset = branch ? 44 : 32
      const direction = branch === 'no' || source.x + offset > bounds.width - 12 ? -1 : 1
      bends.push({ x: Math.max(12, source.x + direction * offset), y: source.y + source.h + gap / 2 })
    }
    const negative = branch === 'no'
    const from = boundary(source, bends[0] ?? target, Boolean(branch), 2)
    const targetType = level.nodes.find(node => node.id === targetId).type
    const to = boundary(target, bends.at(-1) ?? source, targetType === 'decision', 5)
    const points = [from, ...bends, to]
    const path = points.map((point, index) => (index ? 'L' : 'M') + point.x + ',' + point.y).join(' ')
    let markup = '<path d="' + path + '" class="wire' + (negative ? ' negative' : '') +
      '" marker-end="url(#arrow-' + (negative ? 'negative' : 'positive') + ')"/>'
    const following = points[1]
    if (branch && (moved || level.kind === 'trace' || Math.abs(following.x - from.x) > 65)) {
      markup += '<text class="wire-label' + (negative ? ' negative' : '') + '" x="' +
        ((following.x + from.x) / 2 + 5) + '" y="' + ((following.y + from.y) / 2 - 4) + '">' + (negative ? 'No' : 'Sí') + '</text>'
    }
    if (editable) {
      markup = '<g class="wire-action" data-act="disconnect" data-key="' + port + '">' +
        '<title>Quitar flecha</title><path class="wire-hit" d="' + path + '"/>' + markup + '</g>'
    }
    svg.insertAdjacentHTML('beforeend', markup)
  }
}

function boundary(frame, towards, diamond, padding) {
  const dx = towards.x - frame.x
  const dy = towards.y - frame.y
  const x = Math.abs(dx) / (frame.w + padding)
  const y = Math.abs(dy) / (frame.h + padding)
  const ratio = (diamond ? x + y : Math.max(x, y)) || 1
  return { x: frame.x + dx / ratio, y: frame.y + dy / ratio }
}

function positionBlock(graph, block, position) {
  const margin = block.querySelector('.remove-block') ? 13 : 4
  const halfWidth = block.offsetWidth / 2
  const halfHeight = block.offsetHeight / 2
  const portsHeight = block.querySelector('.ports')?.offsetHeight ?? 0
  const width = graph.clientWidth
  const height = graph.clientHeight
  const x = Math.max(halfWidth + margin, Math.min(position.x * width, width - halfWidth - margin))
  const y = Math.max(halfHeight + margin, Math.min(position.y * height, height - halfHeight - portsHeight - margin))
  block.style.left = x + 'px'
  block.style.top = y + 'px'
}

function moveBlock(button, clientX, clientY) {
  const graph = button.closest('.graph-canvas')
  const block = button.closest('.graph-node')
  const position = canvasPosition(graph, clientX, clientY)
  draft.positions[block.dataset.id] = position
  positionBlock(graph, block, position)
  drawGraph(graph, levels[active], draft.answer)
  const restore = mission.querySelector('[data-act="restore-layout"]')
  if (restore) restore.hidden = false
}

function canvasPosition(graph, clientX, clientY) {
  const bounds = graph.getBoundingClientRect()
  return {
    x: Math.max(0, Math.min(1, (clientX - bounds.left) / bounds.width)),
    y: Math.max(0, Math.min(1, (clientY - bounds.top) / bounds.height))
  }
}

function nextBlockPosition(graph) {
  const columns = graph.clientWidth >= 520 ? 3 : 2
  const rows = Math.max(1, Math.floor(graph.clientHeight / 100))
  const positions = Object.values(draft.positions)
  let best
  let bestDistance = -1
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      const position = { x: (col + 0.5) / columns, y: (row + 0.5) / rows }
      const distance = Math.min(...positions.map(placed =>
        Math.hypot((position.x - placed.x) * columns, (position.y - placed.y) * rows)))
      if (distance >= 0.85) return position
      if (distance > bestDistance) {
        best = position
        bestDistance = distance
      }
    }
  }
  return best
}

function addBuilderBlock(id, position) {
  const node = levels[active].nodes.find(item => item.id === id)
  draft.positions[id] = position
  draft.feedback = null
  testRun = undefined
  graphMessage = 'Bloque colocado: ' + node.text + '.'
  return '[data-act="node"][data-key="' + id + '"]'
}

function returnBuilderBlock(id) {
  delete draft.positions[id]
  for (const [port, target] of Object.entries(draft.answer)) {
    if (port.split(':')[0] === id || target === id) delete draft.answer[port]
  }
  if (selected.split(':')[0] === id) selected = ''
  testRun = undefined
  graphMessage = 'Bloque devuelto al menú y flechas retiradas.'
  return '[data-act="add-block"][data-key="' + id + '"]'
}

function clearPaletteDrag() {
  if (!paletteDrag) return
  cancelAnimationFrame(paletteDrag.frame)
  paletteDrag.ghost?.remove()
  mission.querySelector('.graph-board')?.classList.remove('is-drop-target')
  paletteDrag = undefined
}

function previewPaletteDrop() {
  const drag = paletteDrag
  const board = mission.querySelector('.graph-board')
  const hit = document.elementFromPoint(drag.x, drag.y)
  board.classList.toggle('is-drop-target', Boolean(hit?.closest('.graph-canvas')))
  drag.ghost.style.transform = 'translate(' + drag.x + 'px, ' + drag.y + 'px) translate(-50%, -50%)'
  const margin = 52
  const scrollY = drag.y < margin ? -13 : drag.y > window.innerHeight - margin ? 13 : 0
  if (scrollY) window.scrollBy(0, scrollY)
  drag.frame = requestAnimationFrame(previewPaletteDrop)
}

mission.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0) return
  draggedButton = undefined
  const palette = event.target.closest('button[data-act="add-block"]:not(:disabled)')
  if (palette) {
    paletteDrag = { button: palette, pointerId: event.pointerId, x: event.clientX, y: event.clientY }
    palette.setPointerCapture(event.pointerId)
    return
  }
  const button = event.target.closest('button[data-act="node"]:not(:disabled)')
  if (!button) return
  const bounds = button.getBoundingClientRect()
  blockDrag = {
    button, pointerId: event.pointerId, x: event.clientX, y: event.clientY,
    offsetX: event.clientX - (bounds.left + bounds.width / 2),
    offsetY: event.clientY - (bounds.top + bounds.height / 2)
  }
  button.setPointerCapture(event.pointerId)
})

mission.addEventListener('pointermove', event => {
  if (paletteDrag?.pointerId === event.pointerId) {
    if (!paletteDrag.ghost && Math.hypot(event.clientX - paletteDrag.x, event.clientY - paletteDrag.y) < 6) return
    paletteDrag.x = event.clientX
    paletteDrag.y = event.clientY
    if (!paletteDrag.ghost) {
      draggedButton = paletteDrag.button
      const ghost = document.createElement('span')
      ghost.className = paletteDrag.button.className + ' palette-ghost'
      ghost.textContent = paletteDrag.button.textContent
      ghost.setAttribute('aria-hidden', 'true')
      document.body.append(ghost)
      paletteDrag.ghost = ghost
      previewPaletteDrop()
    }
    return
  }
  if (blockDrag?.pointerId !== event.pointerId) return
  const { button, x, y, offsetX, offsetY } = blockDrag
  if (!draggedButton && Math.hypot(event.clientX - x, event.clientY - y) < 6) return
  draggedButton = button
  button.closest('.graph-node').classList.add('is-dragging')
  moveBlock(button, event.clientX - offsetX, event.clientY - offsetY)
})

function endBlockDrag(event) {
  if (paletteDrag?.pointerId === event.pointerId) {
    const graph = event.type === 'pointerup' && paletteDrag.ghost
      ? document.elementFromPoint(event.clientX, event.clientY)?.closest('.graph-canvas')
      : null
    const id = paletteDrag.button.dataset.key
    clearPaletteDrag()
    if (graph && mission.contains(graph)) renderMission(addBuilderBlock(id, canvasPosition(graph, event.clientX, event.clientY)))
    return
  }
  if (blockDrag?.pointerId !== event.pointerId) return
  blockDrag.button.closest('.graph-node').classList.remove('is-dragging')
  blockDrag = undefined
}

mission.addEventListener('pointerup', endBlockDrag)
mission.addEventListener('pointercancel', endBlockDrag)
mission.addEventListener('lostpointercapture', endBlockDrag)

const blockDirections = new Map([
  ['ArrowLeft', [-1, 0]], ['ArrowRight', [1, 0]], ['ArrowUp', [0, -1]], ['ArrowDown', [0, 1]]
])

mission.addEventListener('keydown', event => {
  const button = event.target.closest('button[data-act="node"]:not(:disabled)')
  const direction = blockDirections.get(event.key)
  if (!button || !direction) return
  event.preventDefault()
  const bounds = button.getBoundingClientRect()
  const step = event.shiftKey ? 24 : 8
  moveBlock(button, bounds.left + bounds.width / 2 + direction[0] * step,
    bounds.top + bounds.height / 2 + direction[1] * step)
})

function openLevel(index) {
  if (saving || !levelAvailable(index, Object.keys(progress).length)) return
  active = index
  newDraft()
  render('heading')
  mission.scrollIntoView({ block: 'nearest' })
}

function boardAction(action, key) {
  const level = levels[active]
  if (action === 'test') {
    const sample = level.samples[key]
    if (level.builder && !Object.hasOwn(draft.positions, 'start')) {
      graphMessage = 'Coloca el bloque Inicio para probar el diagrama.'
    } else {
      testRun = { ...simulate(level, draft.answer, sample.input), expected: sample.output, input: sample.input, named: Boolean(sample.label) }
    }
    return '[data-act="test"][data-key="' + key + '"]'
  }
  if (action === 'add-block') {
    const graph = mission.querySelector('.graph-canvas')
    return addBuilderBlock(key, nextBlockPosition(graph))
  }
  if (action === 'return-block') return returnBuilderBlock(key)
  if (action === 'place') {
    draft.answer.push(key)
    return '[data-act="place"]'
  }
  if (action === 'unplace') {
    draft.answer = draft.answer.filter(id => id !== key)
    return '[data-act="place"][data-key="' + key + '"]'
  }
  if (action === 'port') {
    selected = selected === key ? '' : key
    graphMessage = ''
    return '[data-act="port"][data-key="' + key + '"]'
  }
  if (action === 'node') {
    if (!selected) {
      graphMessage = 'Elige primero la salida ↗, Sí o No de un bloque.'
      return '[data-act="node"][data-key="' + key + '"]'
    }
    if (selected.split(':')[0] === key || key === 'start') {
      graphMessage = key === 'start' ? 'Inicio no recibe flechas.' : 'Conecta la flecha a otro bloque.'
      selected = ''
      return '[data-act="node"][data-key="' + key + '"]'
    }
    const port = selected
    draft.answer[port] = key
    graphMessage = 'Flecha guardada: ' + portName(level, port) + ' → ' + level.nodes.find(node => node.id === key).text + '.'
    selected = ''
    testRun = undefined
    return '[data-act="port"][data-key="' + port + '"]'
  }
  if (action === 'disconnect' || action === 'cancel') {
    const port = key ?? selected
    if (action === 'disconnect') {
      delete draft.answer[port]
      testRun = undefined
      graphMessage = key ? 'Flecha retirada. Pulsa el nuevo destino.' : 'Flecha retirada.'
    } else {
      graphMessage = ''
    }
    selected = action === 'disconnect' && key ? port : ''
    return '[data-act="port"][data-key="' + port + '"]'
  }
}

async function checkMission() {
  const level = levels[active]
  const mistake = checkAnswer(level, draft.answer, draft.positions)
  if (mistake) {
    if (!draft.shieldUsed && wallet.consumables.shield > 0 && takeConsumable('shield')) {
      draft.shieldUsed = true
      draft.feedback = {
        style: 'info',
        title: 'Escudo antifallo',
        message: 'Este fallo no resta estrellas. Te quedan ' + wallet.consumables.shield + ' escudos. ' + mistake
      }
      renderMission('feedback')
      return
    }
    draft.mistakes++
    draft.feedback = { style: 'warn', title: 'Revisa tu circuito', message: mistake }
    renderMission('feedback')
    return
  }
  const stars = scoreFor(draft.mistakes)
  if (teacherPreview) {
    draft.solved = true
    draft.feedback = { style: 'good', title: 'Reto superado · ' + '★'.repeat(stars), message: level.explanation }
    render('feedback')
    return
  }
  const key = 'l' + (active + 1)
  const previous = progress[key] ?? 0
  const saved = { ...progress, [key]: Math.max(previous, stars) }
  let storageWarning = ''
  if (offline) {
    progress = saved
    try {
      localStorage.setItem(progressKey, JSON.stringify(saved))
    } catch {
      storageWarning = ' El navegador no ha permitido conservar el avance al cerrar la página.'
    }
  } else {
    const version = authVersion
    saving = true
    renderMission()
    try {
      const remote = await session.saveBestLevel(player, gameId, key, stars)
      if (version !== authVersion) return
      progress = normalizeProgress(remote, levels.length)
    } catch {
      if (version !== authVersion) return
      saving = false
      draft.feedback = { style: 'info', title: 'Circuito correcto', message: 'No se pudo guardar tu avance. Pulsa Comprobar para volver a intentarlo.' }
      renderMission('feedback')
      return
    }
    saving = false
  }
  draft.solved = true
  const reward = stars > previous ? ' · +' + ((stars - previous) * 100) + ' XP' : ''
  const ending = active !== playableCount - 1 ? '' : playableCount < levels.length
    ? ' Has completado los retos disponibles. Los niveles 11 a 15 están en revisión docente.'
    : ' Has completado los quince retos y ganado la insignia Diseño de algoritmos.'
  draft.feedback = {
    style: 'good', title: (ending ? 'Ruta completada' : 'Reto superado') + ' · ' + '★'.repeat(stars) + reward,
    message: level.explanation + ending + storageWarning
  }
  render('feedback')
  syncRank()
}

async function showAdvancedHint() {
  if (draft.solved) return
  if (!revealedHints.has(active)) {
    const version = authVersion
    saving = true
    renderMission()
    const outcome = await account.useHint(extraStanding?.hintPoints ?? 0)
    if (version !== authVersion) return
    saving = false
    wallet = outcome.wallet
    if (!outcome.ok) {
      draft.feedback = { style: 'info', title: 'Pista avanzada', message: reasonText(outcome.error) }
      renderMission('feedback')
      return
    }
    revealedHints.add(active)
  }
  draft.feedback = { style: 'info', title: 'Pista avanzada', message: levels[active].extraHint }
  renderMission('feedback')
}

mission.addEventListener('change', event => {
  const input = event.target.closest('select[data-field]')
  if (!input || saving || draft.solved) return
  draft.answer[input.dataset.field] = input.value && levels[active].kind === 'trace' ? Number(input.value) : input.value
  draft.feedback = null
  get('feedback').replaceChildren()
})

mission.addEventListener('click', event => {
  const button = event.target.closest('[data-act]')
  if (!button || saving) return
  if (button === draggedButton && event.detail !== 0) {
    draggedButton = undefined
    return
  }
  const { act, key } = button.dataset
  if (act === 'next') return openLevel(active + 1)
  if (act === 'check') return checkMission()
  if (act === 'restart') {
    newDraft()
    renderMission('heading')
    return
  }
  if (act === 'restore-layout') {
    draft.positions = {}
    renderMission('[data-act="node"]')
    return
  }
  if (act === 'guide') {
    if (ownsGuide(wallet)) openGuide()
    return
  }
  if (act === 'wild') return showAdvancedHint()
  if (act === 'hint') {
    draft.feedback = {
      style: 'info',
      title: 'Pista gratis',
      message: levels[active].hint
    }
    renderMission('feedback')
    return
  }
  if (draft.solved && act !== 'test') return
  draft.feedback = null
  const focus = boardAction(act, key)
  renderMission(focus)
  if (act === 'add-block') mission.querySelector(focus)?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
})

get('level-map').addEventListener('click', event => {
  const button = event.target.closest('[data-level]')
  if (button) openLevel(Number(button.dataset.level))
})

get('symbol-list').innerHTML = Object.entries(symbols).map(([type, symbol]) =>
  '<div class="symbol-entry"><span class="shape ' + type + '">' + symbol.name + '</span><span>' + symbol.description + '</span></div>'
).join('')
for (const id of ['guide', 'footer-guide']) get(id).onclick = () => get('symbol-guide').showModal()

function startingProgress() {
  const saved = readDemo()
  if (preview && !Object.keys(saved).length) return { ...LOCAL_GAME_PROGRESS }
  return saved
}

if (offline) {
  installSessionMenu(get, preview)
  if (preview) {
    get('profile').textContent = SESSION_LABEL
    get('profile-detail').textContent = SESSION_DETAIL
    get('logout').onclick = async () => {
      const { flushPresence } = await import('../presence-client.js')
      await flushPresence()
      location.href = '/'
    }
  }
  account = createAccount({ preview: true })
  const stored = await account.load()
  applyStored(stored)
  extraStanding = await loadExtraSummary({ preview: true })
  begin(startingProgress(), teacherLocal
    ? { constructionOpen: false, teacherPreview: true }
    : { constructionOpen: true, teacherPreview: false })
  trackPresence(account, stored.presence)
  syncRank()
} else {
  const { startSession } = await import('../gate.js?v=salida-libre')
  const { flushPresence } = await import('../presence-client.js')
  startSession({
    get,
    conceal() {
      graphObserver?.disconnect()
      stage.hidden = true
    },
    onUser(user, version) {
      player = user
      authVersion = version
      saving = false
      teacherPreview = false
      extraStanding = undefined
      revealedHints.clear()
    },
    async onLogout() {
      await flushPresence()
    },
    async onAuthorized(user, activeSession, isCurrent) {
      session = activeSession
      try {
        account = createAccount({ preview: false, session: activeSession, user })
        const stored = await account.load()
        if (!isCurrent()) return
        applyStored(stored)
        trackPresence(account, stored.presence)
      } catch {
        applyStored(null)
      }
      const [saved, access, extras] = await Promise.all([
        activeSession.loadProgress(user, gameId),
        activeSession.loadCircuitoAccess(user),
        loadExtraSummary({ session: activeSession, user }).catch(() => undefined)
      ])
      if (!isCurrent()) return
      extraStanding = extras
      begin(saved, access)
      syncRank()
    }
  })
}
