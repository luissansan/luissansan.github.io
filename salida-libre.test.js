import test from 'node:test'
import assert from 'node:assert/strict'
import { EXIT_ROW, moveLimits, reachedExit, slide, validBoard } from './salida-libre/engine.js'
import { puzzles } from './salida-libre/puzzles.js'
import { solveBoard } from './salida-libre/solver.js'
import { SALIDA_LIBRE } from './progress.js'

test('los diez primeros retos mantienen sus tramos de dificultad', () => {
  for (const [index, puzzle] of puzzles.slice(0, 10).entries()) {
    const [minMoves, maxMoves, minPieces, maxPieces, stage] = index < 3
      ? [3, 6, 4, 5, 'Iniciación'] : index < 7 ? [7, 12, 6, 8, 'Intermedio'] : [13, Infinity, 9, 11, 'PRO']
    assert.equal(puzzle.id, 'l' + (index + 1))
    assert.equal(puzzle.stage, stage)
    assert(puzzle.minimum >= minMoves && puzzle.minimum <= maxMoves)
    assert(puzzle.pieces.length >= minPieces && puzzle.pieces.length <= maxPieces)
    assert(puzzle.minimum > (puzzles[index - 1]?.minimum ?? 0))
  }
  assert.equal(puzzles[9].minimum, 20)
})

test('los cinco retos PRO finales superan 20 movimientos y crecen en dificultad', () => {
  assert.equal(puzzles.length, 15)
  assert.equal(SALIDA_LIBRE.challenges, puzzles.length)
  assert.equal(SALIDA_LIBRE.maxStars, puzzles.length)
  assert.deepEqual(SALIDA_LIBRE.scores, [1])
  assert(puzzles[10].minimum >= 24)
  assert(puzzles.at(-1).minimum >= 45)
  for (const [index, puzzle] of puzzles.slice(10).entries()) {
    assert.equal(puzzle.id, 'l' + (index + 11))
    assert.equal(puzzle.stage, 'PRO final')
    assert.ok(puzzle.hint?.trim())
    assert(puzzle.minimum > puzzles[index + 9].minimum)
  }
})

for (const puzzle of puzzles) {
  test(puzzle.id + ' · ' + puzzle.title + ': BFS verifica el mínimo de ' + puzzle.minimum, () => {
    assert.equal(puzzle.pieces[0].row, EXIT_ROW)
    assert.equal(validBoard(puzzle.pieces), true)
    assert.equal(reachedExit(puzzle.pieces), false)
    const solution = solveBoard(puzzle.pieces)
    assert.equal(solution?.length, puzzle.minimum)
    let pieces = puzzle.pieces
    for (const { index, distance } of solution) {
      pieces = slide(pieces, index, distance)
      assert.ok(pieces)
      assert.equal(validBoard(pieces), true)
    }
    assert.equal(reachedExit(pieces), true)
  })
}

test('la bola y los rectángulos deslizan solo por su eje y no atraviesan obstáculos', () => {
  const pieces = puzzles[0].pieces
  assert.deepEqual(moveLimits(pieces, 0), { min: -2, max: 1 })
  assert.equal(slide(pieces, 0, 3), null)
  assert.equal(slide(pieces, 0, -3), null)
  assert.equal(slide(pieces, 0, 1.5), null)
  assert.equal(slide(pieces, 0, 0), null)
  assert.equal(slide(pieces, 20, 1), null)
  assert.deepEqual(slide(pieces, 0, -2)[0], { ...pieces[0], col: 0 })
  assert.deepEqual(slide(pieces, 1, 3)[1], { ...pieces[1], row: 3 })
  assert.equal(slide(pieces, 1, 4), null)
  assert.deepEqual(slide(slide(pieces, 1, 3), 1, -3), pieces)
})

test('BFS rechaza tableros solapados, fuera de los límites o con la bola fuera de su carril', () => {
  const [ball, ...others] = puzzles[0].pieces
  const invalid = [
    [{ ...ball, col: 4 }, ...others],
    [{ ...ball, col: 6 }, ...others],
    [{ ...ball, row: 1 }, ...others],
    [ball, { axis: 'v', length: 3, row: 4, col: 0 }]
  ]
  for (const pieces of invalid) {
    assert.equal(validBoard(pieces), false)
    assert.equal(solveBoard(pieces), null)
  }
})
