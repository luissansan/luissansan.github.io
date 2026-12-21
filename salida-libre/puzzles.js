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
  ['La esclusa doble', 26, [
    ['h', 1, 2, 0], ['h', 3, 1, 0], ['h', 2, 5, 3], ['v', 2, 3, 4],
    ['v', 2, 0, 5], ['h', 2, 0, 0], ['v', 2, 2, 3], ['h', 2, 0, 3],
    ['v', 2, 4, 0], ['v', 2, 2, 1], ['v', 3, 3, 2], ['v', 2, 2, 5],
    ['v', 2, 1, 4], ['v', 2, 4, 1]
  ], 'Para mover la pieza larga que está debajo del carril de la bola, tendrás que hacerle hueco en la fila de arriba.'],
  ['El andén ciego', 32, [
    ['h', 1, 2, 2], ['v', 2, 1, 1], ['v', 3, 1, 4], ['h', 2, 0, 0],
    ['v', 2, 4, 1], ['v', 2, 3, 5], ['v', 2, 1, 3], ['h', 2, 3, 2],
    ['v', 2, 1, 5], ['h', 2, 5, 3], ['v', 2, 0, 2], ['h', 3, 4, 2],
    ['v', 2, 1, 0], ['v', 3, 3, 0]
  ], 'Puedes adelantar la bola una casilla si primero subes las dos piezas verticales que tiene justo delante.'],
  ['El peine de acero', 41, [
    ['h', 1, 2, 0], ['v', 2, 2, 4], ['h', 2, 3, 2], ['v', 2, 1, 3],
    ['v', 3, 2, 1], ['h', 2, 0, 3], ['v', 2, 3, 0], ['h', 2, 1, 0],
    ['v', 2, 2, 5], ['h', 2, 0, 0], ['h', 2, 4, 2], ['h', 2, 5, 1],
    ['h', 2, 5, 3], ['h', 2, 4, 4], ['v', 2, 1, 2]
  ], 'Saca del carril las piezas verticales más cercanas a la salida. Busca hueco para ellas en la fila de arriba.'],
  ['La cadena de cerrojos', 48, [
    ['h', 1, 2, 1], ['v', 2, 1, 4], ['h', 2, 0, 1], ['v', 2, 2, 3],
    ['h', 2, 5, 2], ['v', 3, 1, 2], ['v', 2, 4, 1], ['v', 3, 2, 5],
    ['h', 2, 4, 2], ['v', 2, 4, 0], ['v', 2, 0, 3], ['v', 2, 0, 0],
    ['h', 2, 3, 0], ['v', 2, 3, 4]
  ], 'Antes de despejar el centro, busca espacio para subir la pieza larga que ocupa parte de la salida.'],
  ['La última contramarcha', 65, [
    ['h', 1, 2, 0], ['v', 2, 1, 3], ['v', 2, 3, 3], ['h', 3, 5, 1],
    ['v', 2, 0, 0], ['h', 2, 0, 3], ['h', 2, 3, 4], ['h', 2, 0, 1],
    ['v', 3, 0, 5], ['v', 2, 4, 4], ['h', 2, 4, 0], ['v', 2, 1, 1],
    ['v', 3, 2, 2]
  ], 'Empieza por la pieza larga de la última fila. Si la apartas, una de las piezas de la columna central podrá bajar.'],
]

export const puzzles = boards.map(([title, minimum, layout, hint], index) => ({
  id: 'l' + (index + 1),
  title,
  minimum,
  stage: index < 3 ? 'Iniciación' : index < 7 ? 'Intermedio' : index < 10 ? 'PRO' : 'PRO final',
  hint,
  pieces: layout.map(([axis, length, row, col]) => ({ axis, length, row, col }))
}))
