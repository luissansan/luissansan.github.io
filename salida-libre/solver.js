import { moveLimits, occupancy, reachedExit, slide, validBoard } from './engine.js'

function key(pieces) {
  return pieces.map(piece => piece.axis === 'h' ? piece.col : piece.row).join('')
}

// Cada arista mueve una sola pieza una distancia legal, de una o más casillas.
export function solveBoard(initial) {
  if (!validBoard(initial)) return null
  const queue = [{ pieces: initial, parent: -1, move: null }]
  const visited = new Set([key(initial)])

  for (let cursor = 0; cursor < queue.length; cursor++) {
    const { pieces } = queue[cursor]
    if (reachedExit(pieces)) {
      const path = []
      for (let i = cursor; queue[i].parent >= 0; i = queue[i].parent) path.push(queue[i].move)
      return path.reverse()
    }

    const grid = occupancy(pieces)
    for (const [index] of pieces.entries()) {
      const { min, max } = moveLimits(pieces, index, grid)
      for (let distance = min; distance <= max; distance++) {
        if (distance === 0) continue
        const next = slide(pieces, index, distance)
        const state = key(next)
        if (visited.has(state)) continue
        visited.add(state)
        queue.push({ pieces: next, parent: cursor, move: { index, distance } })
      }
    }
  }
  return null
}
