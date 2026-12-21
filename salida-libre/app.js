import { composeAccount, loadExtraProgress, loadSummary, publishStanding, saveExtraCompletion } from '../account-store.js?v=salida-15'
import { openPage } from '../boot.js?v=salida-15'
import { el } from '../present.js?v=barra-v2'
import { HINT_POINTS_PER_EXTRA_CHALLENGE, SALIDA_LIBRE } from '../progress.js?v=salida-15'
import { BOARD_SIZE, moveLimits, reachedExit, slide } from './engine.js'
import { puzzles } from './puzzles.js?v=salida-15'

const get = id => document.getElementById(id)
const board = get('board')
const controls = get('pieces')
const status = get('salida-status')
const arrows = { ArrowLeft: ['h', -1], ArrowRight: ['h', 1], ArrowUp: ['v', -1], ArrowDown: ['v', 1] }
let context
let marks
let active
let pieces
let history
let selected
let drag
let saving = false
let saved = false

function button(label, className = '') {
  const node = el('button', className, label)
  node.type = 'button'
  return node
}

function announce(text, focus = false) {
  status.textContent = text
  status.dataset.solved = String(saved)
  if (focus) status.focus({ preventScroll: true })
}

function renderRoute() {
  const count = Object.keys(marks).length
  get('salida-progress-text').textContent = count + ' de ' + puzzles.length + ' retos · ' + count + ' ★'
  get('salida-progress').max = puzzles.length
  get('salida-progress').value = count
  get('salida-levels').replaceChildren(...puzzles.map((puzzle, index) => {
    const control = button('')
    control.disabled = saving || index > count
    control.setAttribute('aria-label', 'Reto ' + (index + 1) + ': ' + puzzle.title
      + (marks[puzzle.id] ? ', superado' : index > count ? ', bloqueado' : ''))
    control.append(el('span', 'salida-level-number', String(index + 1)), el('span', 'salida-level-name', puzzle.title))
    if (marks[puzzle.id]) control.append(el('span', 'salida-level-star', '★'))
    if (active === index) control.setAttribute('aria-current', 'step')
    control.onclick = () => openPuzzle(index, true)
    const item = el('li')
    item.append(control)
    return item
  }))
}

function renderBoard() {
  for (const [index, piece] of pieces.entries()) {
    const node = controls.children[index]
    node.style.setProperty('--row', piece.row)
    node.style.setProperty('--col', piece.col)
    node.setAttribute('aria-pressed', String(index === selected))
    const name = index === 0 ? 'Bola, horizontal' : 'Pieza ' + node.textContent + ', ' + (piece.axis === 'h' ? 'horizontal' : 'vertical')
    node.setAttribute('aria-label', name + ', fila ' + (piece.row + 1) + ', columna ' + (piece.col + 1))
  }
}

function renderActions() {
  get('move-count').textContent = String(history.length)
  get('undo').disabled = saving || history.length === 0
  get('restart').disabled = saving || history.length === 0
  get('retry-save').hidden = saving || saved || !reachedExit(pieces)
  get('next-puzzle').hidden = !saved || active + 1 === puzzles.length
}

function openPuzzle(index, focus = false) {
  if (saving || index >= puzzles.length || index > Object.keys(marks).length) return
  endDrag()
  active = index
  const puzzle = puzzles[index]
  pieces = puzzle.pieces
  history = []
  selected = undefined
  saved = false
  get('puzzle-title').textContent = puzzle.title
  get('puzzle-stage').textContent = 'RETO ' + (index + 1) + ' / ' + puzzles.length + ' · ' + puzzle.stage
  get('move-minimum').textContent = String(puzzle.minimum)
  const strategy = get('strategy')
  strategy.open = false
  strategy.hidden = !puzzle.hint
  get('strategy-text').textContent = puzzle.hint ?? ''
  controls.replaceChildren(...pieces.map((piece, i) => {
    const node = button(i === 0 ? '' : String.fromCharCode(64 + i), i === 0 ? 'salida-piece salida-ball' : 'salida-piece')
    node.dataset.piece = i
    node.dataset.axis = piece.axis
    node.style.setProperty('--width', piece.axis === 'h' ? piece.length : 1)
    node.style.setProperty('--height', piece.axis === 'v' ? piece.length : 1)
    return node
  }))
  announce('')
  renderRoute()
  renderBoard()
  renderActions()
  if (focus) get('puzzle-title').focus()
}

async function finishPuzzle() {
  if (saving || saved || !reachedExit(pieces)) return
  const ctx = context
  const id = puzzles[active].id
  const isNew = !marks[id]
  if (isNew) {
    saving = true
    renderActions()
    renderRoute()
    announce('Guardando el reto…')
    try {
      const remote = await saveExtraCompletion(ctx, SALIDA_LIBRE, id)
      if (context !== ctx || ctx.isCurrent?.() === false) return
      marks = remote
      saved = marks[id] === 1
    } catch {
      if (context !== ctx || ctx.isCurrent?.() === false) return
    }
    saving = false
  } else {
    saved = true
  }
  renderActions()
  renderRoute()
  if (!saved) {
    announce('Has encontrado la salida. No se pudo guardar el reto. Puedes volver a intentarlo.', true)
    return
  }
  announce('¡Salida libre! Reto superado en ' + history.length + ' movimientos.'
    + (isNew ? ' +1 ★ en este juego y +' + HINT_POINTS_PER_EXTRA_CHALLENGE + ' puntos de pista.' : ''), true)
  if (isNew && !ctx.preview) {
    const summary = await loadSummary(ctx).catch(() => null)
    if (summary && context === ctx && ctx.isCurrent?.() !== false) {
      const { tasks, wallet, profile } = ctx.stored
      await publishStanding(ctx, composeAccount(summary, tasks, wallet, profile))
    }
  }
}

function movePiece(index, distance) {
  if (saving || reachedExit(pieces)) return
  const next = slide(pieces, index, distance)
  if (!next) return
  history.push(pieces)
  pieces = next
  selected = index
  renderBoard()
  renderActions()
  if (reachedExit(pieces)) finishPuzzle()
  else announce('Movimiento ' + history.length + '.')
}

function endDrag() {
  if (!drag) return
  const { node, pointer } = drag
  drag = undefined
  node.classList.remove('dragging')
  node.style.removeProperty('transform')
  if (node.hasPointerCapture(pointer)) node.releasePointerCapture(pointer)
}

function dragDistance(event) {
  const coordinate = drag.horizontal ? event.clientX : event.clientY
  const offset = (coordinate - drag.start) / drag.cell
  return Math.max(drag.limits.min, Math.min(drag.limits.max, offset))
}

board.addEventListener('pointerdown', event => {
  const node = event.target.closest('[data-piece]')
  if (!node || drag || saving || reachedExit(pieces) || event.button !== 0) return
  event.preventDefault()
  const index = Number(node.dataset.piece)
  const horizontal = pieces[index].axis === 'h'
  drag = {
    node, index, horizontal,
    pointer: event.pointerId,
    start: horizontal ? event.clientX : event.clientY,
    cell: board.getBoundingClientRect().width / BOARD_SIZE,
    limits: moveLimits(pieces, index)
  }
  node.setPointerCapture(event.pointerId)
  node.focus({ preventScroll: true })
  node.classList.add('dragging')
})

board.addEventListener('pointermove', event => {
  if (drag?.pointer !== event.pointerId) return
  const offset = dragDistance(event) * drag.cell
  drag.node.style.transform = drag.horizontal ? 'translateX(' + offset + 'px)' : 'translateY(' + offset + 'px)'
})

board.addEventListener('pointerup', event => {
  if (drag?.pointer !== event.pointerId) return
  const index = drag.index
  const distance = Math.round(dragDistance(event))
  endDrag()
  movePiece(index, distance)
})

for (const type of ['pointercancel', 'lostpointercapture']) {
  board.addEventListener(type, event => {
    if (drag?.pointer === event.pointerId) endDrag()
  })
}

board.addEventListener('focusin', event => {
  const node = event.target.closest('[data-piece]')
  if (!node) return
  selected = Number(node.dataset.piece)
  renderBoard()
})

board.addEventListener('keydown', event => {
  const node = event.target.closest('[data-piece]')
  const direction = arrows[event.key]
  if (!node || !direction) return
  event.preventDefault()
  if (drag || saving || reachedExit(pieces)) return
  const index = Number(node.dataset.piece)
  const [axis, distance] = direction
  if (pieces[index].axis !== axis) return
  movePiece(index, distance)
})

get('undo').onclick = () => {
  if (saving || !history.length) return
  endDrag()
  pieces = history.pop()
  saved = false
  announce('Movimiento deshecho.')
  renderBoard()
  renderActions()
}
get('restart').onclick = () => openPuzzle(active, true)
get('retry-save').onclick = finishPuzzle
get('next-puzzle').onclick = () => openPuzzle(active + 1, true)

openPage({
  vista: SALIDA_LIBRE.preview,
  get,
  conceal() {
    endDrag()
    context = undefined
    get('salida-game').hidden = true
  },
  async run(ctx) {
    const levels = await loadExtraProgress(ctx, SALIDA_LIBRE).catch(error => {
      if (error.code !== 'permission-denied') throw error
      return null
    })
    if (ctx.isCurrent?.() === false) return
    if (!levels) {
      const notice = el('div', 'gate-intro')
      notice.append(el('h2', '', 'Salida libre todavía está en preparación'),
        el('p', '', 'Cuando se publiquen las reglas de guardado, podrás jugar con tu cuenta.'))
      get('gate').replaceChildren(notice)
      return
    }
    context = ctx
    marks = levels
    saving = false
    get('gate').hidden = true
    get('salida-game').hidden = false
    get('profile').hidden = false
    if (ctx.preview) {
      document.querySelectorAll('.brand, .header-back').forEach(link => { link.href = '/?vista=panel' })
    }
    openPuzzle(Math.min(Object.keys(marks).length, puzzles.length - 1))
  }
})
