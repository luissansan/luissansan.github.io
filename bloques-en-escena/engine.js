export const LIMITS = { x: 240, y: 180, blocks: 40, depth: 3, steps: 280 }
export const DIRECTIONS = [0, 90, 180, -90]
const VECTORS = [[0, 1], [1, 0], [0, -1], [-1, 0]]
const SENSORS = { wall: 'tocando muro delante', trap: 'tocando trampa delante', goal: 'tocando su meta', equals: 'la variable es igual a' }

const number = (label, min, max, initial) => ({ label, min, max, initial })
const select = (label, values) => ({ label, values })
const condition = select('Condición', 'conditions')
const variable = select('Variable', 'variables')
const message = select('Mensaje', 'messages')
const amount = number('Valor', -480, 480, 1)
const conditionFields = { test: condition, name: variable, value: number('Igual a', -480, 480, 3) }
export const BLOCKS = {
  go: { category: 'motion', label: 'Ir a x / y', fields: { x: number('x', -240, 240, 0), y: number('y', -180, 180, 0) } },
  point: { category: 'motion', label: 'Apuntar en dirección', fields: { direction: select('Dirección', DIRECTIONS) } },
  move: { category: 'motion', label: 'Mover pasos', fields: { steps: number('Pasos', -480, 480, 60) } },
  turn: { category: 'motion', label: 'Girar un cuarto de vuelta', fields: { turn: select('Grados', [-90, 90]) } },
  moveVar: { category: 'motion', label: 'Mover los pasos de una variable', fields: { name: variable } },
  repeat: { category: 'control', label: 'Repetir', fields: { times: number('Veces', 1, 24, 2) }, slots: ['body'] },
  until: { category: 'sensor', label: 'Repetir hasta que', fields: conditionFields, slots: ['body'] },
  if: { category: 'sensor', label: 'Si … entonces', fields: conditionFields, slots: ['body'] },
  ifElse: { category: 'sensor', label: 'Si … entonces / si no', fields: conditionFields, slots: ['body', 'otherwise'] },
  set: { category: 'variable', label: 'Dar a la variable el valor', fields: { name: variable, value: amount } },
  add: { category: 'variable', label: 'Sumar a la variable', fields: { name: variable, value: amount } },
  open: { category: 'control', label: 'Abrir compuerta', fields: {} },
  send: { category: 'message', label: 'Enviar mensaje', fields: { message } }
}

export function fieldOptions(level, field) {
  if (field.values === 'conditions') return level.conditions.map(value => [value, SENSORS[value]])
  if (field.values === 'variables') return Object.keys(level.variables).map(name => [name, name])
  if (field.values === 'messages') return level.messages.map(name => [name, name])
  return field.values?.map(value => [value, value + '°'])
}

export function activeFields(spec, block) {
  return Object.entries(spec.fields).filter(([key]) => spec.fields.test !== condition || block.test === 'equals' || key === 'test')
}

export function newBlock(level, op) {
  const block = { op }
  for (const [key, field] of Object.entries(BLOCKS[op].fields)) {
    block[key] = fieldOptions(level, field)?.[0]?.[0] ?? field.initial
  }
  for (const slot of BLOCKS[op].slots ?? []) block[slot] = []
  return block
}

export function emptyProgram(level) {
  return level.scripts.map(script => ({ ...script, blocks: [] }))
}

export function countBlocks(blocks) {
  return blocks.reduce((sum, block) => sum + 1 + (BLOCKS[block.op]?.slots ?? [])
    .reduce((nested, slot) => nested + countBlocks(block[slot]), 0), 0)
}

function validateProgram(level, scripts) {
  let count = 0
  function validStack(blocks, depth) {
    return Array.isArray(blocks) && blocks.every(block => {
      const spec = BLOCKS[block?.op]
      if (++count > LIMITS.blocks || depth > LIMITS.depth || !spec || !level.palette.includes(block.op)) return false
      return activeFields(spec, block).every(([key, field]) => {
        const value = block[key]
        return field.values ? fieldOptions(level, field).some(([option]) => option === value)
          : Number.isInteger(value) && value >= field.min && value <= field.max
      }) && (spec.slots ?? []).every(slot => validStack(block[slot], depth + 1))
    })
  }
  if (!Array.isArray(scripts) || scripts.length !== level.scripts.length) return -1
  const valid = scripts.every((script, index) => {
    const expected = level.scripts[index]
    return script?.actor === expected.actor && script.event === expected.event
      && (script.event !== 'receive' || level.messages.includes(script.message))
      && validStack(script.blocks, 0)
  })
  return valid ? count : -1
}

export function initialScene(level) {
  return {
    actors: Object.fromEntries(Object.entries(level.actors).map(([id, actor]) => [id, { ...actor, trail: [{ x: actor.x, y: actor.y }] }])),
    variables: { ...level.variables },
    collected: new Set(),
    switchOn: false,
    gateOpen: false,
    messages: [],
    variableMoves: [],
    increments: [],
    checks: new Set(),
    step: 0,
    current: null,
    error: ''
  }
}

function touches(actor, target, reach = 10) {
  return Math.abs(actor.x - target.x) <= reach && Math.abs(actor.y - target.y) <= reach
}

function barrier(level, state, point) {
  const gate = level.gate && !state.gateOpen ? [level.gate] : []
  return level.walls.concat(gate).some(wall => touches(point, wall, 13))
}

function* path(actor, steps) {
  const { x, y, direction } = actor
  const [dx, dy] = VECTORS[DIRECTIONS.indexOf(direction)]
  const segments = Math.max(1, Math.ceil(Math.abs(steps) / 6))
  for (let n = 1; n <= segments; n++) yield { x: x + dx * steps * n / segments, y: y + dy * steps * n / segments }
}

function sensor(level, state, actor, block) {
  if (block.test === 'equals') return state.variables[block.name] === block.value
  if (block.test === 'goal') return level.goals.some(goal => goal.actor === actor.id && touches(actor, goal))
  for (const point of path(actor, 60)) {
    if (block.test === 'wall' && barrier(level, state, point)) return true
    if (block.test === 'trap' && level.traps.some(trap => touches(point, trap, 13))) return true
  }
  return false
}

function stepTo(level, state, actor, point) {
  if (Math.abs(point.x) > LIMITS.x || Math.abs(point.y) > LIMITS.y) {
    state.error = actor.label + ' salió del escenario. Revisa las coordenadas y los pasos.'
  } else if (barrier(level, state, point)) {
    state.error = actor.label + ' chocó con un muro o una compuerta cerrada.'
  } else if (level.traps.some(trap => touches(point, trap, 13))) {
    state.error = actor.label + ' tocó una trampa. Comprueba el sensor antes de avanzar.'
  } else {
    Object.assign(actor, point)
    for (const [index, coin] of level.coins.entries()) {
      if (touches(actor, coin) && (!coin.actor || coin.actor === actor.id)) state.collected.add(index)
    }
    if (level.switch && actor.id === level.switch.actor && touches(actor, level.switch)) state.switchOn = true
  }
  return !state.error
}

function checkGoal(level, state) {
  if (state.collected.size !== level.coins.length) return 'Quedan fichas por recoger.'
  if (level.switch && !state.switchOn) return 'Falta activar el interruptor.'
  if (level.gate && !state.gateOpen) return 'Falta abrir la compuerta.'
  if (level.goals.some(goal => {
    const actor = state.actors[goal.actor]
    return !touches(actor, goal) || (goal.direction !== undefined && actor.direction !== goal.direction)
      || (goal.message && actor.motionMessage !== goal.message)
  })) return 'Revisa la posición y la orientación final de cada objeto.'
  if (Object.entries(level.targets).some(([name, value]) => state.variables[name] !== value)) return 'El monitor de variables no tiene todavía los valores pedidos.'
  if (level.stepPattern && (state.variableMoves.length !== level.stepPattern.length
    || level.stepPattern.some((steps, index) => steps !== state.variableMoves[index]))) {
    return 'Usa la variable para avanzar primero 60, después 120 y finalmente 180 pasos.'
  }
  if (level.counter) {
    const increments = state.increments.filter(mark => mark.name === level.counter)
    if (increments.length !== level.coins.length || increments.some((mark, index) =>
      mark.by !== 1 || mark.value !== index + 1 || mark.collected !== index + 1)) {
      return 'Suma una unidad al contador justo después de recoger cada ficha.'
    }
  }
  if (level.checks.some(key => !state.checks.has(key))) return 'Usa el sensor indicado para decidir durante el recorrido.'
  let lastMessage = -1
  for (const { actor, message, value, name, position } of level.protocol) {
    lastMessage = state.messages.findIndex((log, index) => index > lastMessage && log.actor === actor
      && log.message === message && log.variables[name] === value && touches(log, position))
    if (lastMessage < 0) return 'Revisa quién envía cada mensaje, desde qué casilla y el valor de la variable en ese instante.'
  }
  return ''
}

export function starsFor(success, used, optimal, failures = 0) {
  if (!success) return 0
  if (used > optimal + 2) return 1
  return used <= optimal && failures === 0 ? 3 : 2
}

export function createExecution(level, scripts, { failures = 0 } = {}) {
  const state = initialScene(level)
  const count = validateProgram(level, scripts)
  const queue = []
  let result

  function finish(error) {
    state.current = null
    state.error = error
    result = { success: !error, stars: starsFor(!error, count, level.optimal, failures), count, error }
  }

  function* runStack(actor, blocks, script) {
    for (const block of blocks) {
      switch (block.op) {
        case 'repeat':
          for (let n = 0; n < block.times; n++) {
            yield block
            yield* runStack(actor, block.body, script)
          }
          continue
        case 'until': {
          let met
          do {
            met = sensor(level, state, actor, block)
            state.checks.add(block.op + ':' + block.test + ':' + met)
            yield block
            if (!met) yield* runStack(actor, block.body, script)
          } while (!met)
          continue
        }
        case 'if':
        case 'ifElse': {
          const met = sensor(level, state, actor, block)
          state.checks.add(block.op + ':' + block.test + ':' + met)
          yield block
          if (met) yield* runStack(actor, block.body, script)
          else if (block.op === 'ifElse') yield* runStack(actor, block.otherwise, script)
          continue
        }
        case 'move':
        case 'moveVar': {
          const steps = block.op === 'move' ? block.steps : state.variables[block.name]
          if (block.op === 'moveVar') state.variableMoves.push(steps)
          for (const point of path(actor, steps)) {
            if (!stepTo(level, state, actor, point)) break
          }
          actor.motionMessage = script.message
          actor.trail.push({ x: actor.x, y: actor.y })
          break
        }
        case 'go':
          stepTo(level, state, actor, { x: block.x, y: block.y })
          actor.motionMessage = script.message
          actor.trail.push({ x: actor.x, y: actor.y, jump: true })
          break
        case 'point': actor.direction = block.direction; break
        case 'turn':
          actor.direction = DIRECTIONS[(DIRECTIONS.indexOf(actor.direction) + block.turn / 90 + 4) % 4]
          break
        case 'set': state.variables[block.name] = block.value; break
        case 'add':
          state.variables[block.name] += block.value
          state.increments.push({
            name: block.name, by: block.value, value: state.variables[block.name], collected: state.collected.size
          })
          break
        case 'open':
          if (level.gate?.actor !== actor.id || (level.switch && !state.switchOn)
            || state.collected.size < level.gate.coins || state.variables[level.gate.name] !== level.gate.value) {
            state.error = 'La compuerta sigue cerrada. Revisa el objeto, las fichas y la variable que pide el reto.'
          } else state.gateOpen = true
          break
        case 'send':
          state.messages.push({ actor: actor.id, message: block.message, x: actor.x, y: actor.y, variables: { ...state.variables } })
          schedule('receive', block.message)
          break
      }
      yield block
    }
  }

  function schedule(event, message) {
    for (const script of scripts) {
      if (script.event === event && (event === 'flag' || script.message === message) && script.blocks.length) {
        queue.push({ actor: script.actor, iterator: runStack(state.actors[script.actor], script.blocks, script) })
      }
    }
  }

  if (count < 0) finish('Hay un bloque o parámetro inválido. Revisa el programa.')
  else if (!count) finish('Añade bloques al programa antes de ejecutarlo.')
  else schedule('flag')

  return {
    state,
    get result() { return result },
    tick() {
      if (result) return
      while (queue.length) {
        const job = queue.shift()
        const frame = job.iterator.next()
        if (frame.done) continue
        if (++state.step > LIMITS.steps) {
          finish('Se ha detenido el programa. Puede haber un bucle infinito o demasiadas ejecuciones.')
        } else if (state.error) {
          finish(state.error)
        } else {
          state.current = { actor: job.actor, block: frame.value }
          queue.push(job)
        }
        return
      }
      finish(checkGoal(level, state))
    }
  }
}

export function runProgram(level, scripts, options) {
  const run = createExecution(level, scripts, options)
  while (!run.result) run.tick()
  return { state: run.state, ...run.result }
}
