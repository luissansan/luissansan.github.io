// Cada pieza usa [eje, longitud, fila, columna]. La primera es la bola.
const boards = [
  ['Abre paso', 3, [
    ['h', 1, 2, 2], ['v', 3, 0, 4], ['v', 2, 1, 5], ['h', 2, 3, 0]
  ]],
  ['Un hueco abajo', 4, [
    ['h', 1, 2, 2], ['h', 3, 3, 2], ['v', 2, 1, 5], ['v', 3, 0, 4]
  ]],
  ['Cruce estrecho', 6, [
    ['h', 1, 2, 1], ['h', 3, 4, 2], ['v', 3, 0, 3], ['v', 3, 3, 1],
    ['v', 3, 2, 0]
  ]],
  ['El carril derecho', 7, [
    ['h', 1, 2, 0], ['v', 2, 0, 5], ['h', 2, 5, 2], ['v', 3, 1, 4],
    ['h', 2, 5, 4], ['v', 3, 2, 2]
  ]],
  ['Cambio de sitio', 9, [
    ['h', 1, 2, 0], ['v', 3, 1, 3], ['h', 2, 5, 3], ['v', 3, 1, 5],
    ['v', 3, 1, 2], ['h', 2, 0, 1], ['v', 3, 1, 1]
  ]],
  ['Paso en cadena', 10, [
    ['h', 1, 2, 1], ['v', 3, 0, 5], ['h', 3, 4, 0], ['v', 3, 0, 2],
    ['v', 2, 4, 3], ['h', 2, 3, 2], ['h', 2, 5, 4]
  ]],
  ['Dos obstáculos', 12, [
    ['h', 1, 2, 0], ['h', 2, 0, 4], ['v', 3, 0, 2], ['v', 3, 2, 5],
    ['h', 3, 3, 2], ['v', 3, 2, 1], ['h', 2, 1, 3], ['h', 3, 5, 0]
  ]],
  ['Cruce de carriles', 13, [
    ['h', 1, 2, 0], ['v', 2, 2, 5], ['h', 2, 5, 3], ['h', 2, 0, 4],
    ['v', 3, 2, 3], ['v', 2, 3, 4], ['h', 2, 3, 0], ['v', 3, 0, 1],
    ['v', 3, 3, 2]
  ]],
  ['Espacio prestado', 16, [
    ['h', 1, 2, 0], ['v', 2, 1, 4], ['v', 3, 0, 3], ['h', 2, 0, 0],
    ['v', 2, 3, 1], ['v', 2, 1, 1], ['h', 2, 4, 3], ['v', 2, 0, 2],
    ['v', 3, 2, 2], ['v', 3, 0, 5]
  ]],
  ['La última salida', 20, [
    ['h', 1, 2, 0], ['h', 2, 1, 3], ['h', 2, 5, 2], ['h', 3, 4, 3],
    ['v', 3, 0, 2], ['v', 2, 2, 3], ['h', 2, 3, 4], ['h', 2, 3, 0],
    ['v', 2, 1, 5], ['h', 2, 0, 0], ['v', 2, 1, 1]
  ]],
]

export const puzzles = boards.map(([title, minimum, layout], index) => ({
  id: 'l' + (index + 1),
  title,
  minimum,
  stage: index < 3 ? 'Iniciación' : index < 7 ? 'Intermedio' : 'PRO',
  pieces: layout.map(([axis, length, row, col]) => ({ axis, length, row, col }))
}))
