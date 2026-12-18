const step = (code, run) => ({ code, run })
const assign = (name, expression, value) => step(name + ' ← ' + expression, (state, next) => {
  state[name] = value(state)
  return { next }
})
const go = line => step('Ir a ' + line, () => ({ next: line - 1 }))
const branch = (expression, condition, line) => step('Si ' + expression + ', ir a ' + line,
  (state, next) => ({ next: condition(state) ? line - 1 : next }))
const show = (expression, value) => step('Mostrar ' + expression + ' y terminar',
  state => ({ output: value(state) }))
const skip = step('Saltar esta instrucción', (_, next) => ({ next }))
const line = (original, ...options) => ({ original, options: options.length ? options : [skip] })
const example = (input, expected) => ({ input, expected })

export const challenges = [
  {
    title: 'El área del tablero', skill: 'Secuencia',
    task: 'El taller necesita calcular el área de un tablero rectangular. El programa ya recibe el ancho y el largo en centímetros. Debe mostrar el área en cm².',
    hint: 'Con ancho 3 y largo 5, caben tres filas de cinco cuadrados.',
    explanation: 'Multiplicar el ancho por el largo cuenta todos los cuadrados. Sumarlos solo combina dos longitudes.',
    lines: [
      line(assign('area', 'ancho + largo', s => s.ancho + s.largo),
        assign('area', 'ancho × largo', s => s.ancho * s.largo),
        assign('area', '2 × (ancho + largo)', s => 2 * (s.ancho + s.largo))),
      line(show('area', s => s.area))
    ],
    tests: [example({ ancho: 3, largo: 5 }, 15), example({ ancho: 2, largo: 6 }, 12)]
  },
  {
    title: 'El saldo del kiosco', skill: 'Variables',
    task: 'Una tarjeta tiene un saldo inicial. Primero se le añade una recarga y después se descuenta una compra. El programa debe mostrar el saldo final.',
    hint: 'Después de la recarga, busca en la traza si el saldo inicial sigue incluido.',
    explanation: 'La recarga se suma al saldo que ya había. Asignar solo la recarga borra el valor anterior.',
    lines: [
      line(assign('saldo', 'inicial', s => s.inicial)),
      line(assign('saldo', 'recarga', s => s.recarga),
        assign('saldo', 'saldo − recarga', s => s.saldo - s.recarga),
        assign('saldo', 'saldo + recarga', s => s.saldo + s.recarga)),
      line(assign('saldo', 'saldo − compra', s => s.saldo - s.compra)),
      line(show('saldo', s => s.saldo))
    ],
    tests: [example({ inicial: 10, recarga: 5, compra: 3 }, 12), example({ inicial: 4, recarga: 0, compra: 4 }, 0)]
  },
  {
    title: 'Justo en el límite', skill: 'Condiciones',
    task: 'Un equipo se clasifica si consigue 50 puntos o más. El programa debe mostrar «Clasificado» o «En espera».',
    hint: 'Compara la rama que se ejecuta con 49, 50 y 51 puntos.',
    explanation: 'El 50 también cumple el requisito. El operador ≥ incluye el límite y > lo excluye.',
    lines: [
      line(branch('puntos > 50', s => s.puntos > 50, 3),
        branch('puntos ≥ 50', s => s.puntos >= 50, 3),
        branch('puntos = 50', s => s.puntos === 50, 3)),
      line(show('«En espera»', () => 'En espera')),
      line(show('«Clasificado»', () => 'Clasificado'))
    ],
    tests: [example({ puntos: 49 }, 'En espera'), example({ puntos: 50 }, 'Clasificado'), example({ puntos: 51 }, 'Clasificado')]
  },
  {
    title: 'Préstamo en el aula', skill: 'Operadores lógicos',
    task: 'Solo se presta el portátil si hay un equipo libre y la persona ha entregado su carné. El programa indica «Prestar» o «Esperar».',
    hint: 'Busca qué ocurre cuando se cumple solo uno de los requisitos.',
    explanation: 'La conjunción Y exige ambos requisitos. Con O bastaba cumplir cualquiera de ellos.',
    lines: [
      line(branch('libre O carnet', s => s.libre || s.carnet, 3),
        branch('libre', s => s.libre, 3),
        branch('libre Y carnet', s => s.libre && s.carnet, 3)),
      line(show('«Esperar»', () => 'Esperar')),
      line(show('«Prestar»', () => 'Prestar'))
    ],
    tests: [
      example({ libre: true, carnet: true }, 'Prestar'), example({ libre: true, carnet: false }, 'Esperar'),
      example({ libre: false, carnet: true }, 'Esperar'), example({ libre: false, carnet: false }, 'Esperar')
    ]
  },
  {
    title: 'La cuenta atrás', skill: 'Bucles',
    task: 'Un cronómetro debe descontar de uno en uno hasta llegar a cero y mostrar cuántos pasos ha dado. La entrada es un número entero no negativo.',
    hint: 'En la traza, compara dos valores consecutivos de n.',
    explanation: 'Cada paso resta exactamente una unidad a n y suma una al contador. Si n aumenta, el bucle nunca llega a cero.',
    lines: [
      line(assign('pasos', '0', () => 0)),
      line(branch('n ≤ 0', s => s.n <= 0, 6)),
      line(assign('n', 'n − 2', s => s.n - 2),
        assign('n', 'n − 1', s => s.n - 1),
        assign('n', 'n + 1', s => s.n + 1)),
      line(assign('pasos', 'pasos + 1', s => s.pasos + 1)),
      line(go(2)),
      line(show('pasos', s => s.pasos))
    ],
    tests: [example({ n: 0 }, 0), example({ n: 1 }, 1), example({ n: 5 }, 5)]
  },
  {
    title: 'Una suma que pierde memoria', skill: 'Acumuladores',
    task: 'Suma los números del 1 al n, incluido n. Si n vale 0, la suma es 0.',
    hint: 'Con n = 3, la suma debería pasar por 1, 3 y 6.',
    explanation: 'La variable suma debe conservar el total anterior y añadir i en cada vuelta.',
    lines: [
      line(assign('suma', '0', () => 0)),
      line(assign('i', '1', () => 1)),
      line(branch('i > n', s => s.i > s.n, 7)),
      line(assign('suma', 'i', s => s.i),
        assign('suma', 'suma + 1', s => s.suma + 1),
        assign('suma', 'suma + i', s => s.suma + s.i)),
      line(assign('i', 'i + 1', s => s.i + 1)),
      line(go(3)),
      line(show('suma', s => s.suma))
    ],
    tests: [example({ n: 0 }, 0), example({ n: 1 }, 1), example({ n: 4 }, 10)]
  },
  {
    title: 'El cero marca el final', skill: 'Centinela',
    task: 'Suma los movimientos de una lista hasta el primer 0. Una cifra negativa es una retirada válida. La lista siempre contiene un 0 de cierre y su primera posición es la 0.',
    hint: 'Prueba el caso con −2. Una retirada debe cambiar el saldo y dejar que el bucle continúe.',
    explanation: 'Solo el cero marca el final. También hay que procesar los importes negativos que aparecen antes de él.',
    lines: [
      line(assign('saldo', '0', () => 0)),
      line(assign('i', '0', () => 0)),
      line(branch('lista[i] ≤ 0', s => s.lista[s.i] <= 0, 7),
        branch('lista[i] = 0', s => s.lista[s.i] === 0, 7),
        branch('lista[i] > 0', s => s.lista[s.i] > 0, 7)),
      line(assign('saldo', 'saldo + lista[i]', s => s.saldo + s.lista[s.i])),
      line(assign('i', 'i + 1', s => s.i + 1)),
      line(go(3)),
      line(show('saldo', s => s.saldo))
    ],
    tests: [example({ lista: [5, -2, 0, 99] }, 3), example({ lista: [0, 7] }, 0), example({ lista: [-4, 6, 0] }, 2)]
  },
  {
    title: 'La primera lectura', skill: 'Índices y trazas',
    task: 'Cuenta cuántas lecturas son mayores que 20. La primera posición de una lista es la 0 y una lista vacía debe dar 0.',
    hint: 'Mira el primer índice que aparece en la traza. ¿Qué lectura se visita primero?',
    explanation: 'Empezar en el índice 0 hace que la primera lectura también se evalúe. La condición de salida ya evita leer más allá del final.',
    lines: [
      line(assign('cuenta', '0', () => 0)),
      line(assign('i', '1', () => 1),
        assign('i', 'longitud(lecturas)', s => s.lecturas.length),
        assign('i', '0', () => 0)),
      line(branch('i ≥ longitud(lecturas)', s => s.i >= s.lecturas.length, 8)),
      line(branch('lecturas[i] ≤ 20', s => s.lecturas[s.i] <= 20, 6)),
      line(assign('cuenta', 'cuenta + 1', s => s.cuenta + 1)),
      line(assign('i', 'i + 1', s => s.i + 1)),
      line(go(3)),
      line(show('cuenta', s => s.cuenta))
    ],
    tests: [example({ lecturas: [] }, 0), example({ lecturas: [24] }, 1), example({ lecturas: [22, 18, 20, 26] }, 2)]
  },
  {
    title: 'Filas del mosaico', skill: 'Bucles anidados', pro: true,
    task: 'El mosaico tiene filas × columnas celdas. Recorre todas sus filas y, en cada una, todas sus columnas. Muestra cuántas celdas se han visitado.',
    hint: 'Sigue el valor de columna al empezar la segunda fila. El primer índice de cada fila es 1.',
    explanation: 'El contador del bucle interior vuelve a 1 al empezar cada fila. Si empieza con el número de fila, se saltan las primeras columnas.',
    lines: [
      line(assign('total', '0', () => 0)),
      line(assign('fila', '1', () => 1)),
      line(branch('fila > filas', s => s.fila > s.filas, 11)),
      line(assign('columna', 'fila', s => s.fila),
        assign('columna', '1', () => 1),
        assign('columna', 'columnas', s => s.columnas)),
      line(branch('columna > columnas', s => s.columna > s.columnas, 9)),
      line(assign('total', 'total + 1', s => s.total + 1)),
      line(assign('columna', 'columna + 1', s => s.columna + 1)),
      line(go(5)),
      line(assign('fila', 'fila + 1', s => s.fila + 1)),
      line(go(3)),
      line(show('total', s => s.total))
    ],
    tests: [example({ filas: 1, columnas: 3 }, 3), example({ filas: 3, columnas: 2 }, 6), example({ filas: 2, columnas: 0 }, 0)]
  },
  {
    title: 'La racha más larga', skill: 'Traza de estados', pro: true,
    task: 'En una lista de partidas, 1 indica victoria y 0 indica derrota. Recorre la lista desde la posición 0 y muestra la mayor cantidad de victorias consecutivas. Una lista vacía da 0.',
    hint: 'Sigue racha y mejor por separado en [1, 1, 0, 1]. ¿Qué valor debe olvidar una derrota?',
    explanation: 'Una derrota pone a cero la racha actual. La mejor racha se conserva, incluso cuando termina la secuencia de victorias que la produjo.',
    lines: [
      line(assign('racha', '0', () => 0)),
      line(assign('mejor', '0', () => 0)),
      line(assign('i', '0', () => 0)),
      line(branch('i ≥ longitud(partidas)', s => s.i >= s.partidas.length, 13)),
      line(branch('partidas[i] = 0', s => s.partidas[s.i] === 0, 10)),
      line(assign('racha', 'racha + 1', s => s.racha + 1)),
      line(branch('racha ≤ mejor', s => s.racha <= s.mejor, 11)),
      line(assign('mejor', 'racha', s => s.racha)),
      line(go(11)),
      line(assign('racha', 'mejor', s => s.mejor),
        assign('racha', '1', () => 1),
        assign('racha', '0', () => 0)),
      line(assign('i', 'i + 1', s => s.i + 1)),
      line(go(4)),
      line(show('mejor', s => s.mejor))
    ],
    tests: [
      example({ partidas: [1, 1, 0, 1] }, 2), example({ partidas: [0, 1, 0, 1, 1] }, 2),
      example({ partidas: [0, 0] }, 0), example({ partidas: [] }, 0)
    ]
  }
]
