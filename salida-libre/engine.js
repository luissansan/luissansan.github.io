export const BOARD_SIZE = 6
export const EXIT_ROW = 2

function cells(piece) {
  return Array.from({ length: piece.length }, (_, i) => [
    piece.row + (piece.axis === 'v' ? i : 0),
    piece.col + (piece.axis === 'h' ? i : 0)
  ])
}

export function validBoard(pieces) {
  const ball = pieces[0]
  if (!ball || ball.axis !== 'h' || ball.row !== EXIT_ROW || ball.length !== 1) return false
  const used = new Set()
  for (const [index, piece] of pieces.entries()) {
    if (!['h', 'v'].includes(piece.axis) || (index > 0 && ![2, 3].includes(piece.length))) return false
    for (const [row, col] of cells(piece)) {
      if (![row, col].every(value => Number.isInteger(value) && value >= 0 && value < BOARD_SIZE)) return false
      const cell = row * BOARD_SIZE + col
      if (used.has(cell)) return false
      used.add(cell)
    }
  }
  return true
}

export function occupancy(pieces) {
  const occupied = Array(BOARD_SIZE * BOARD_SIZE).fill(false)
  for (const piece of pieces) {
    for (const [row, col] of cells(piece)) occupied[row * BOARD_SIZE + col] = true
  }
  return occupied
}

export function moveLimits(pieces, index, occupied = occupancy(pieces)) {
  const piece = pieces[index]
  const horizontal = piece.axis === 'h'
  const start = horizontal ? piece.col : piece.row
  const cell = at => horizontal ? piece.row * BOARD_SIZE + at : at * BOARD_SIZE + piece.col
  let before = start - 1
  let after = start + piece.length
  while (before >= 0 && !occupied[cell(before)]) before--
  while (after < BOARD_SIZE && !occupied[cell(after)]) after++
  return { min: before + 1 - start, max: after - start - piece.length }
}

export function slide(pieces, index, distance) {
  if (!pieces[index] || !Number.isInteger(distance) || distance === 0) return null
  const { min, max } = moveLimits(pieces, index)
  if (distance < min || distance > max) return null
  const piece = { ...pieces[index] }
  const position = piece.axis === 'h' ? 'col' : 'row'
  piece[position] += distance
  return pieces.map((other, at) => at === index ? piece : other)
}

export function reachedExit(pieces) {
  return pieces[0].row === EXIT_ROW && pieces[0].col === BOARD_SIZE - 1
}
