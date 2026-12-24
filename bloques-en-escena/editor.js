import { el } from '../present.js?v=barra-v3'
import { activeFields, BLOCKS, countBlocks, fieldOptions, LIMITS, newBlock } from './engine.js?v=bloques-escena'

const LABELS = { motion: 'Movimiento', control: 'Control', sensor: 'Sensores', variable: 'Variables', message: 'Mensajes' }

function button(text, label, action, className = 'scene-mini') {
  const node = el('button', className, text)
  node.type = 'button'
  if (label) node.setAttribute('aria-label', label)
  node.onclick = action
  return node
}

function selectFor(label, choices, value, change) {
  const input = el('select', 'browser-default')
  for (const [key, text] of choices) input.append(new Option(text, key))
  input.value = String(value)
  input.onchange = () => change(input.value)
  const field = el('label', '', label)
  field.append(input)
  return field
}

export function createEditor({ host, scriptsHost, stackHost, paletteHost, countHost, onEdit, onLimit }) {
  let level
  let scripts
  let selected
  let target
  let targetDepth
  let runningBlock
  const rows = new Map()
  const stackButtons = new Map()

  function size() {
    return scripts.reduce((total, script) => total + countBlocks(script.blocks), 0)
  }

  function setTarget(stack, depth) {
    target = stack
    targetDepth = depth
    for (const [body, control] of stackButtons) {
      control.setAttribute('aria-pressed', String(body === target))
      control.closest('.scene-stack').dataset.target = String(body === target)
    }
  }

  function chooseScript(index) {
    selected = index
    target = scripts[index].blocks
    targetDepth = 0
    render()
  }

  function paintScripts() {
    const actors = Object.values(level.actors)
    scriptsHost.replaceChildren()
    const { actor } = scripts[selected]
    if (actors.length > 1) {
      const selector = selectFor('Objeto', actors.map(item => [item.id, item.label]), actor,
        value => { chooseScript(scripts.findIndex(script => script.actor === value)); scriptsHost.querySelector('select').focus() })
      selector.querySelector('select').dataset.pick = 'actor'
      scriptsHost.append(selector)
    }
    const hooks = scripts.flatMap((script, index) => script.actor === actor ? [[index, script.event === 'flag' ? 'Bandera verde' : 'Al recibir']] : [])
    if (hooks.length > 1) {
      const selector = selectFor('Guion', hooks, selected, value => {
        chooseScript(Number(value))
        scriptsHost.querySelector('[data-pick="hook"]').focus()
      })
      selector.querySelector('select').dataset.pick = 'hook'
      scriptsHost.append(selector)
    }
  }

  function paintEvent(script) {
    const event = el('div', 'scene-block scene-event')
    event.dataset.category = 'event'
    if (script.event === 'flag') event.append(el('strong', '', 'Al pulsar la bandera verde'))
    else {
      const field = selectFor('Al recibir', level.messages.map(message => [message, message]), script.message, value => {
        script.message = value
        onEdit()
      })
      field.querySelector('select').dataset.field = 'message'
      event.append(field)
    }
    return event
  }

  function update(focus) {
    render()
    onEdit()
    focus?.()?.focus()
  }

  function rearrange(stack, index, change) {
    const current = stack[index]
    stack.splice(index, 1)
    if (change) stack.splice(index + change, 0, current)
    const next = change ? current : stack[Math.min(index, stack.length - 1)]
    update(() => rows.get(next)?.querySelector('[data-edit="remove"]') ?? stackButtons.get(stack))
  }

  function paintParams(block, spec) {
    const params = el('div', 'scene-params')
    for (const [key, field] of activeFields(spec, block)) {
      let label
      const choices = fieldOptions(level, field)
      if (choices) {
        label = selectFor(field.label, choices, block[key], value => {
          block[key] = typeof choices[0][0] === 'number' ? Number(value) : value
          if (key === 'test') update(() => rows.get(block)?.querySelector('[data-field="test"]'))
          else onEdit()
        })
      } else {
        const input = el('input', 'scene-number')
        input.type = 'number'
        input.required = true
        input.min = field.min
        input.max = field.max
        input.step = '1'
        input.value = block[key]
        input.oninput = () => {
          if (input.validity.valid) block[key] = input.valueAsNumber
          onEdit()
        }
        label = el('label', '', field.label)
        label.append(input)
      }
      label.querySelector('input, select').dataset.field = key
      params.append(label)
    }
    return params
  }

  function paintStack(stack, depth, label, slot) {
    const area = el('div', 'scene-stack')
    area.dataset.slot = slot
    const strip = el('div', 'scene-stack-bar')
    const addHere = button('Añadir aquí', 'Añadir bloques en ' + label.toLowerCase(), () => setTarget(stack, depth))
    strip.append(el('span', '', label), addHere)
    area.append(strip)
    stackButtons.set(stack, addHere)

    for (const [index, block] of stack.entries()) {
      const spec = BLOCKS[block.op]
      const row = el('div', 'scene-block')
      row.dataset.category = spec.category
      row.dataset.block = block.op
      rows.set(block, row)
      const head = el('div', 'scene-block-head')
      const tools = el('div', 'scene-block-tools')
      for (const [key, symbol, title, offset, disabled] of [
        ['up', '↑', 'Subir', -1, index === 0],
        ['down', '↓', 'Bajar', 1, index === stack.length - 1],
        ['remove', '×', 'Borrar', 0, false]
      ]) {
        const control = button(symbol, title + ' ' + spec.label, () => rearrange(stack, index, offset))
        control.dataset.edit = key
        control.disabled = disabled
        tools.append(control)
      }
      head.append(el('strong', '', spec.label), tools)
      row.append(head, paintParams(block, spec))
      for (const child of spec.slots ?? []) {
        const section = child === 'otherwise' ? 'Si no' : block.op.startsWith('if') ? 'Entonces' : 'Dentro del bucle'
        row.append(paintStack(block[child], depth + 1, section, child))
      }
      area.append(row)
    }
    return area
  }

  function paintPalette() {
    const groups = new Map()
    for (const op of level.palette) {
      const spec = BLOCKS[op]
      if (!groups.has(spec.category)) groups.set(spec.category, el('div', 'scene-tiles'))
      const tile = button('+ ' + spec.label, 'Añadir ' + spec.label, () => {
        if (size() >= LIMITS.blocks || (spec.slots && targetDepth >= LIMITS.depth)) {
          onLimit('El editor admite ' + LIMITS.blocks + ' bloques y ' + LIMITS.depth + ' niveles de anidación.')
          return
        }
        target.push(newBlock(level, op))
        renderStack()
        onEdit()
      }, 'scene-tile')
      tile.dataset.category = spec.category
      tile.dataset.op = op
      groups.get(spec.category).append(tile)
    }
    paletteHost.replaceChildren(el('h3', '', 'Paleta'), el('p', '', 'Elige «Añadir aquí» en el guion o dentro de un bloque y pulsa un bloque de la paleta.'))
    for (const [category, tiles] of groups) paletteHost.append(el('p', '', LABELS[category]), tiles)
  }

  function renderStack() {
    rows.clear()
    stackButtons.clear()
    const script = scripts[selected]
    stackHost.replaceChildren(paintEvent(script), paintStack(script.blocks, 0, 'Guion', 'root'))
    if (!stackButtons.has(target)) {
      target = script.blocks
      targetDepth = 0
    }
    setTarget(target, targetDepth)
    countHost.textContent = size() + ' bloques · óptimo ' + level.optimal
    highlight(runningBlock)
  }

  function render() {
    paintScripts()
    renderStack()
  }

  function highlight(block) {
    if (rows.has(runningBlock)) delete rows.get(runningBlock).dataset.running
    runningBlock = block
    if (rows.has(runningBlock)) rows.get(runningBlock).dataset.running = 'true'
  }

  return {
    mount(nextLevel, nextScripts) {
      level = nextLevel
      scripts = nextScripts
      runningBlock = undefined
      chooseScript(0)
      paintPalette()
    },
    lock(locked) { host.disabled = locked },
    validate() {
      const invalid = host.querySelector('input:invalid')
      if (invalid) invalid.reportValidity()
      return !invalid
    },
    highlight
  }
}
