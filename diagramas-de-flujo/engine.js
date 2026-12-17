export function exits(node) {
  if (node.id === 'end') return []
  if (node.type === 'decision') return [node.id + ':yes', node.id + ':no']
  return [node.id]
}

export function simulate(level, edges, input) {
  const state = structuredClone(input)
  const visited = []
  const output = []
  let current = 'start'
  for (let steps = 0; steps < 80; steps++) {
    visited.push(current)
    if (current === 'end') return { status: 'finished', visited, output }
    const node = level.nodes.find(item => item.id === current)
    let result
    try {
      result = level.operations[current]?.(state, output)
    } catch {
      // Un bloque que necesita un dato que todavía no se ha leído detiene la prueba sin romper la página.
      return { status: 'invalid', visited, output, port: current }
    }
    const port = node.type === 'decision' ? current + (result ? ':yes' : ':no') : current
    current = edges[port]
    if (!current) return { status: 'incomplete', visited, output, port }
  }
  return { status: 'loop', visited, output }
}

export function checkAnswer(level, answer, placed = {}) {
  if (level.kind === 'order') {
    if (answer.length !== level.answer.length) return 'Todavía quedan bloques por colocar.'
    const index = level.answer.findIndex((id, i) => answer[i] !== id)
    return index < 0 ? '' : 'Revisa la posición ' + (index + 1) + '. Piensa qué necesita ocurrir antes de ese paso.'
  }
  if (level.kind === 'symbols' || level.kind === 'trace') {
    const expected = level.kind === 'symbols' ? level.cards.map(card => card.type) : level.questions.map(item => item.correct)
    const missing = expected.findIndex((_, i) => answer[i] === undefined || answer[i] === '')
    if (missing !== -1) return 'Completa la respuesta ' + (missing + 1) + '.'
    const wrong = expected.findIndex((value, i) => answer[i] !== value)
    return wrong === -1 ? '' : 'Revisa la respuesta ' + (wrong + 1) + '. ' + (level.kind === 'symbols' ? 'Piensa qué función cumple ese bloque.' : 'Sigue las flechas desde Inicio con los datos del caso.')
  }
  const ports = Object.keys(level.edges)
  if (level.builder) {
    const required = new Set(['start', ...Object.values(level.edges)])
    if (Object.keys(placed).some(id => !required.has(id))) {
      return 'Todavía hay bloques de sobra en el tablero. Devuélvelos al menú.'
    }
    if ([...required].some(id => !Object.hasOwn(placed, id))) {
      return 'Faltan bloques necesarios en el tablero. Revisa el enunciado.'
    }
  }
  const missing = ports.find(port => !answer[port])
  if (missing) return 'Falta conectar ' + portName(level, missing) + '.'
  const wrong = ports.find(port => level.edges[port] !== answer[port])
  return wrong ? 'Revisa el destino de ' + portName(level, wrong) + '.' : ''
}

export function portName(level, port) {
  const [id, branch] = port.split(':')
  const name = level.nodes.find(node => node.id === id)?.text ?? id
  return branch ? 'la rama ' + (branch === 'yes' ? 'Sí' : 'No') + ' de «' + name + '»' : 'la salida de «' + name + '»'
}

export { normalizeProgress } from '../progress.js'

export function scoreFor(mistakes, usedHint) {
  return Math.max(1, 3 - Number(usedHint) - Math.min(2, mistakes))
}
