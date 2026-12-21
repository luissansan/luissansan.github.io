import { composeAccount, loadExtraProgress, loadSummary, publishStanding, saveExtraCompletion } from '../account-store.js?v=ranking-sesion'
import { openPage } from '../boot.js?v=ranking-sesion'
import { el } from '../present.js?v=barra-v2'
import { CAZA_ERROR, EXTRA_STAR_LIMIT, EXTRA_XP_LIMIT, HINT_POINTS_PER_EXTRA_CHALLENGE } from '../progress.js?v=salida-libre'
import { challenges } from './challenges.js'
import { checkCorrection, simulate } from './engine.js'

const get = id => document.getElementById(id)
const showValue = value => value === undefined ? 'sin valor'
  : typeof value === 'boolean' ? (value ? 'sí' : 'no')
  : Array.isArray(value) ? '[' + value.map(showValue).join(', ') + ']'
  : String(value)
const variables = values => Object.entries(values).map(([name, value]) => name + ' = ' + showValue(value)).join(' · ')
const live = ctx => ctx.isCurrent?.() !== false
const topic = CAZA_ERROR
let context
let levels
let active
let selected
let option
let results
let saving = false
let solved = false

get('extra-limit').textContent = EXTRA_STAR_LIMIT + ' ★ · ' + EXTRA_XP_LIMIT + ' XP'

function button(label, className, action) {
  const node = el('button', className, label)
  node.type = 'button'
  node.onclick = action
  return node
}

function feedback(message, status = '', focus = false) {
  const node = get('caza-feedback')
  node.textContent = message
  node.dataset.status = status
  if (focus) node.focus()
}

function completionCount() {
  return Object.keys(levels).length
}

function renderRoute() {
  const completed = completionCount()
  get('caza-progress-text').textContent = completed + ' de ' + challenges.length + ' retos · ' + completed + ' ★'
  get('caza-progress').max = challenges.length
  get('caza-progress').value = completed
  get('caza-levels').replaceChildren(...challenges.map((challenge, index) => {
    const control = button('', '', () => openChallenge(index, true))
    const solvedBefore = index < completed
    control.setAttribute('aria-label', 'Reto ' + (index + 1) + ': ' + challenge.title
      + (solvedBefore ? ', superado' : index > completed ? ', bloqueado' : ''))
    control.append(el('span', 'caza-level-num', String(index + 1)),
      el('span', 'caza-level-title', challenge.title))
    if (solvedBefore) control.append(el('span', 'caza-level-star', '★'))
    if (index === active) control.setAttribute('aria-current', 'step')
    control.disabled = saving || index > completed
    const item = el('li')
    item.append(control)
    return item
  }))
}

function correction() {
  return option === undefined ? undefined : { line: selected, option }
}

function chooseLine(index) {
  if (saving || solved) return
  selected = index
  option = undefined
  results = []
  renderCode()
  renderTests()
  feedback('')
  get('correction-options').querySelector('input').focus()
}

function renderCode() {
  const challenge = challenges[active]
  get('program-lines').replaceChildren(...challenge.lines.map((line, index) => {
    const chosen = selected === index
    const instruction = chosen && option !== undefined ? line.options[option] : line.original
    const control = button('', 'caza-line', () => chooseLine(index))
    control.append(el('span', 'caza-line-num', String(index + 1)), el('code', '', instruction.code))
    control.setAttribute('aria-pressed', String(chosen))
    control.disabled = saving || solved
    const item = el('li')
    item.append(control)
    return item
  }))
  const fieldset = get('correction')
  fieldset.hidden = selected === undefined
  fieldset.disabled = saving || solved
  if (fieldset.hidden) return

  get('correction-title').textContent = 'Sustituir la línea ' + (selected + 1)
  get('correction-options').replaceChildren(...challenge.lines[selected].options.map((instruction, index) => {
    const label = el('label', 'caza-option')
    const radio = el('input')
    radio.type = 'radio'
    radio.name = 'replacement'
    radio.checked = option === index
    radio.onchange = () => {
      option = index
      results = []
      const control = get('program-lines').children[selected].querySelector('code')
      control.textContent = instruction.code
      renderTests()
      feedback('')
    }
    label.append(radio, el('code', '', instruction.code))
    return label
  }))
}

function traceDetails(result, open) {
  const trace = el('details', 'caza-trace')
  trace.open = open
  const list = el('ol', 'caza-trace-list')
  for (const step of result.trace) {
    const item = el('li')
    item.append(el('code', '', 'L' + step.line + ' · ' + step.code), el('span', '', variables(step.values)))
    list.append(item)
  }
  trace.append(el('summary', '', 'Ver traza (' + result.trace.length + ' pasos)'), list)
  return trace
}

const noOutput = {
  loop: 'Se ha detenido el recorrido tras demasiados pasos. Revisa si el bucle termina.',
  unfinished: 'El recorrido ha terminado sin mostrar un resultado.'
}

function renderTests(openCase) {
  const challenge = challenges[active]
  get('challenge-tests').replaceChildren(...challenge.tests.map((test, index) => {
    const card = el('article', 'caza-case')
    const title = el('h4', '', 'Caso ' + (index + 1))
    const input = el('p', '', 'Entrada · ')
    input.append(el('code', '', variables(test.input)))
    const expected = el('p', '', 'Salida esperada · ' + showValue(test.expected))
    const run = button('Probar caso ' + (index + 1), 'btn outlined button', () => {
      results[index] = simulate(challenge, test, correction())
      renderTests(index)
      const result = get('challenge-tests').children[index].querySelector('summary')
      result.focus()
      feedback('Caso ' + (index + 1) + ': ' + resultText(results[index]), results[index].status)
    })
    run.disabled = saving
    card.append(title, input, expected, run)
    const result = results[index]
    if (result) {
      card.dataset.status = result.status
      card.append(el('p', '', resultText(result)), traceDetails(result, index === openCase))
    }
    return card
  }))
}

function resultText(result) {
  if (result.status === 'pass') return '✓ Correcto · ' + showValue(result.output)
  return noOutput[result.status] ?? 'Salida obtenida · ' + showValue(result.output)
}

function render() {
  renderRoute()
  renderCode()
  renderTests()
  get('run-tests').disabled = saving
  get('check-correction').disabled = saving
  get('check-correction').hidden = solved
  get('next-challenge').hidden = !solved || active + 1 === challenges.length
}

function openChallenge(index, focus = false) {
  active = index
  selected = undefined
  option = undefined
  solved = false
  results = []
  const challenge = challenges[active]
  get('challenge-skill').textContent = 'RETO ' + (index + 1) + ' / ' + challenges.length
    + ' · ' + (challenge.pro ? 'PRO · ' : '') + challenge.skill
  get('challenge-title').textContent = challenge.title
  get('challenge-task').textContent = challenge.task
  get('challenge-hint').textContent = challenge.hint
  get('challenge-hint').closest('details').open = false
  feedback('')
  render()
  if (focus) get('challenge-title').focus()
}

function runTests() {
  const outcome = checkCorrection(challenges[active], correction())
  results = outcome.results
  renderTests()
  const passing = results.filter(result => result.status === 'pass').length
  feedback(passing + ' de ' + results.length + ' casos correctos.', outcome.passed ? 'pass' : 'wrong')
  return outcome.passed
}

async function check() {
  if (saving || solved) return
  if (!correction()) {
    feedback('Selecciona una línea y elige una corrección. Puedes probar primero el algoritmo original.', '', true)
    return
  }
  if (!runTests()) {
    feedback('Aún falla algún caso. Abre su traza para ver dónde se desvía el recorrido.', 'wrong', true)
    return
  }

  const ctx = context
  const key = 'l' + (active + 1)
  const earned = !levels[key]
  saving = true
  render()
  feedback('Guardando el reto…')
  try {
    const saved = await saveExtraCompletion(ctx, topic, key)
    if (!live(ctx)) return
    levels = saved
    solved = levels[key] === 1
  } catch {
    if (!live(ctx)) return
  }
  saving = false
  render()
  if (!solved) {
    feedback('La corrección funciona. No se pudo guardar el reto. Pulsa Comprobar para reintentar.', 'wrong', true)
    return
  }
  const done = completionCount() === challenges.length ? 'Ruta completada.' : 'Reto superado.'
  const reward = earned
    ? ' +1 ★ y ' + topic.xpPerStar + ' XP en este juego. +' + HINT_POINTS_PER_EXTRA_CHALLENGE + ' puntos de pista.'
    : ''
  feedback(done + reward + ' ' + challenges[active].explanation, 'pass', true)
  if (!ctx.preview) {
    const summary = await loadSummary(ctx).catch(() => null)
    if (summary && live(ctx)) {
      const { tasks, wallet, profile } = ctx.stored
      await publishStanding(ctx, composeAccount(summary, tasks, wallet, profile))
    }
  }
}

get('run-tests').onclick = runTests
get('check-correction').onclick = check
get('next-challenge').onclick = () => openChallenge(active + 1, true)

openPage({
  vista: topic.preview,
  get,
  conceal() {
    context = undefined
    get('caza-game').hidden = true
  },
  async run(ctx) {
    const saved = await loadExtraProgress(ctx, topic).catch(error => {
      if (error.code !== 'permission-denied') throw error
      return null
    })
    if (!live(ctx)) return
    if (saved === null) {
      const gate = get('gate')
      const notice = el('div', 'gate-intro')
      notice.append(el('h2', '', 'Caza el error todavía está en preparación'),
        el('p', '', 'Cuando se publiquen las reglas de guardado, podrás jugar con tu cuenta.'))
      gate.replaceChildren(notice)
      return
    }
    context = ctx
    levels = saved
    saving = false
    get('gate').hidden = true
    get('caza-game').hidden = false
    get('profile').hidden = false
    if (ctx.preview) {
      document.querySelectorAll('.brand, .header-back').forEach(link => { link.href = '/?vista=panel' })
    }
    openChallenge(Math.min(completionCount(), challenges.length - 1))
  }
})
