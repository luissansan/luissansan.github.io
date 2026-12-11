const start = (x, y) => ({ id: 'start', type: 'terminal', text: 'Inicio', x, y })
const end = (x, y) => ({ id: 'end', type: 'terminal', text: 'Fin', x, y })
const process = (id, text, x, y) => ({ id, type: 'process', text, x, y })
const io = (id, text, x, y) => ({ id, type: 'io', text, x, y })
const decision = (id, text, x, y) => ({ id, type: 'decision', text, x, y })

export const symbols = {
  terminal: { name: 'Inicio o fin', description: 'Marca dónde empieza o termina el algoritmo.' },
  io: { name: 'Entrada o salida', description: 'Lee un dato o muestra un resultado.' },
  process: { name: 'Proceso', description: 'Ejecuta una operación, como calcular o asignar.' },
  decision: { name: 'Decisión', description: 'Comprueba una condición y abre dos caminos: Sí y No.' }
}

export const levels = [
  {
    title: 'Enciende la consola', topic: 'Secuencias', stage: 'Fundamentos', kind: 'order',
    mission: 'La consola se ha quedado sin batería. Ordena los bloques para conectarla, encenderla y ver el menú.',
    instruction: 'Pulsa los bloques en orden. Pulsa un bloque colocado para devolverlo a la bandeja.',
    hint: 'Conecta el cable antes de encender. El menú aparece cuando la consola ya está encendida.',
    explanation: 'En una secuencia cada paso se ejecuta una vez y las flechas indican en qué orden.',
    cards: [start(), process('on', 'Encender la consola'), io('menu', 'Mostrar el menú'), process('plug', 'Conectar el cable'), end()],
    answer: ['start', 'plug', 'on', 'menu', 'end']
  },
  {
    title: 'Cada bloque, su forma', topic: 'Simbología', stage: 'Fundamentos', kind: 'symbols',
    mission: 'Un marcador de juego mezcla entradas, cálculos, salidas y decisiones. Ponle a cada acción el símbolo adecuado.',
    instruction: 'Elige una forma para cada bloque. Puedes consultar la guía de símbolos.',
    hint: 'Leer y mostrar comparten símbolo. El rombo contiene una pregunta que se responde con Sí o No.',
    explanation: 'Leer la puntuación y mostrar el récord son operaciones de entrada o salida. Sumar es un proceso y comparar es una decisión.',
    cards: [
      start(), io('points', 'Leer la puntuación'), process('bonus', 'Sumar 10 puntos'),
      decision('record', '¿Puntuación > récord?'), io('result', 'Mostrar el récord')
    ]
  },
  {
    title: 'La puerta del torneo', topic: 'Trazar una decisión', stage: 'Fundamentos', kind: 'trace',
    mission: 'Para entrar al torneo necesitas al menos 50 puntos. Sigue las flechas con dos puntuaciones distintas.',
    instruction: 'Selecciona la salida que produce cada caso.',
    hint: 'El signo ≥ incluye el 50. Una puntuación de 49 toma la otra rama.',
    explanation: 'Con 50 se cumple la condición y el flujo sale por Sí. Con 49 se toma la rama No.',
    nodes: [start(50, 9), decision('check', '¿Puntos ≥ 50?', 50, 34), io('pass', 'Mostrar «Entra»', 25, 65), io('fail', 'Mostrar «Espera»', 75, 65), end(50, 89)],
    edges: { start: 'check', 'check:yes': 'pass', 'check:no': 'fail', pass: 'end', fail: 'end' },
    questions: [
      { prompt: '¿Qué muestra con 50 puntos?', options: ['Entra', 'Espera'], correct: 0 },
      { prompt: '¿Qué muestra con 49 puntos?', options: ['Entra', 'Espera'], correct: 1 }
    ]
  },
  {
    title: 'Pase al escenario', topic: 'Construir una bifurcación', stage: 'Decisiones', kind: 'graph',
    mission: 'Lee la edad. A partir de 16 años, muestra «Acceso». Para edades inferiores, muestra «Espera». Las dos ramas acaban en Fin.',
    instruction: 'Pulsa la salida de un bloque y después su destino. Completa las dos ramas del rombo.',
    hint: 'Desde el rombo, Sí va hacia «Acceso» y No hacia «Espera». Ambas salidas apuntan a Fin.',
    explanation: 'Una decisión tiene dos flechas de salida. Las dos ramas se reúnen en Fin.',
    nodes: [start(50, 8), io('read', 'Leer edad', 50, 25), decision('check', '¿Edad ≥ 16?', 50, 44), io('pass', 'Mostrar «Acceso»', 25, 69), io('fail', 'Mostrar «Espera»', 75, 69), end(50, 91)],
    edges: { start: 'read', read: 'check', 'check:yes': 'pass', 'check:no': 'fail', pass: 'end', fail: 'end' },
    samples: [{ input: { edad: 16 }, output: ['Acceso'] }, { input: { edad: 15 }, output: ['Espera'] }],
    operations: { check: s => s.edad >= 16, pass: show('Acceso'), fail: show('Espera') }
  },
  {
    title: 'Doble control', topic: 'Decisiones encadenadas', stage: 'Decisiones', kind: 'graph',
    mission: 'Una sala de ensayo exige reserva y aforo disponible. Comprueba primero la reserva. Si existe, revisa el aforo. Muestra «Entra» solo cuando se cumplen las dos condiciones.',
    instruction: 'Completa las flechas. Las dos condiciones pueden llevar a la misma salida «Denegado».',
    hint: 'La rama Sí de la reserva lleva a la pregunta sobre el aforo. Una respuesta No en cualquiera de los rombos lleva a «Denegado».',
    explanation: 'Dos decisiones sucesivas representan una condición Y. Si falla la primera, el programa puede ir directamente a la salida.',
    height: 440,
    nodes: [start(47, 8), decision('reserve', '¿Hay reserva?', 47, 27), decision('capacity', '¿Aforo libre?', 27, 49), io('pass', 'Mostrar «Entra»', 24, 72), io('fail', 'Mostrar «Denegado»', 75, 64), end(47, 91)],
    edges: { start: 'reserve', 'reserve:yes': 'capacity', 'reserve:no': 'fail', 'capacity:yes': 'pass', 'capacity:no': 'fail', pass: 'end', fail: 'end' },
    samples: [
      { input: { reserva: true, aforo: false }, output: ['Denegado'] },
      { input: { reserva: false, aforo: true }, output: ['Denegado'] },
      { input: { reserva: true, aforo: true }, output: ['Entra'] }
    ],
    operations: { reserve: s => s.reserva, capacity: s => s.aforo, pass: show('Entra'), fail: show('Denegado') }
  },
  {
    title: 'Tres vueltas', topic: 'Trazar un bucle', stage: 'Bucles', kind: 'trace',
    mission: 'El entrenamiento empieza con vuelta = 1. Sigue el retorno al rombo y averigua cuántas veces se repite el cuerpo.',
    instruction: 'Anota el valor de vuelta cada vez que vuelvas al rombo y responde.',
    hint: 'El 3 todavía cumple la condición. Tras mostrarlo, el contador pasa a 4 y la próxima comprobación toma la rama No.',
    explanation: 'El cuerpo se ejecuta con vuelta = 1, 2 y 3. Con vuelta = 4 el rombo desvía el flujo hacia Fin.',
    height: 435,
    nodes: [start(44, 8), process('init', 'vuelta ← 1', 44, 23), decision('check', '¿vuelta ≤ 3?', 44, 43), io('show', 'Mostrar vuelta', 44, 64), process('inc', 'vuelta ← vuelta + 1', 44, 85), end(78, 64)],
    edges: { start: 'init', init: 'check', 'check:yes': 'show', 'check:no': 'end', show: 'inc', inc: 'check' },
    routes: { inc: [[19, 85], [19, 43]], 'check:no': [[78, 43]] },
    questions: [
      { prompt: '¿Qué valores aparecen en pantalla?', options: ['1, 2', '1, 2, 3', '1, 2, 3, 4'], correct: 1 },
      { prompt: '¿Qué valor tiene vuelta al salir del bucle?', options: ['2', '3', '4'], correct: 2 }
    ]
  },
  {
    title: 'Repara la recarga', topic: 'Detectar un bucle defectuoso', stage: 'Bucles', kind: 'graph',
    mission: 'El robot empieza con energía 0 y recarga de dos en dos hasta llegar a 6. El circuito ya tiene flechas, pero un error hace que salga tras la primera recarga.',
    instruction: 'Cambia la flecha equivocada. Prueba después el circuito.',
    hint: 'Tras sumar 2 hay que volver al rombo para comprobar de nuevo la energía.',
    explanation: 'El retorno conecta el último paso del cuerpo con la condición del bucle. Las recargas dejan la energía en 2, 4 y 6.',
    nodes: [start(44, 8), process('init', 'energía ← 0', 44, 25), decision('check', '¿energía < 6?', 44, 46), process('inc', 'energía ← energía + 2', 44, 72), io('out', 'Mostrar energía', 78, 69), end(78, 90)],
    edges: { start: 'init', init: 'check', 'check:yes': 'inc', 'check:no': 'out', inc: 'check', out: 'end' },
    initial: { start: 'init', init: 'check', 'check:yes': 'inc', 'check:no': 'out', inc: 'out', out: 'end' },
    routes: { 'inc>check': [[16, 72], [16, 46]], 'check:no': [[78, 46]] },
    samples: [{ input: {}, output: [6] }],
    operations: { init: assign('energy', () => 0), check: s => s.energy < 6, inc: assign('energy', s => s.energy + 2), out: output(s => s.energy) }
  },
  {
    title: 'Suma tu inventario', topic: 'Contador y acumulador', stage: 'Bucles', kind: 'graph',
    mission: 'Suma los números del 1 al N. Empieza con total = 0 e i = 1. En cada vuelta suma i al total y luego incrementa i. Muestra el total al salir.',
    instruction: 'Conecta la preparación, el cuerpo del bucle y la salida. Prueba también N = 0.',
    hint: 'Primero suma el valor de i que comprueba el rombo. Incrementa i después y vuelve a comprobar la condición.',
    explanation: 'i cambia para recorrer los números. total conserva la suma de todas las vueltas. Con N = 0 el cuerpo no se ejecuta.',
    height: 485,
    nodes: [start(44, 7), process('init', 'total ← 0, i ← 1', 44, 23), decision('check', '¿i ≤ N?', 44, 43), process('add', 'total ← total + i', 44, 63), process('inc', 'i ← i + 1', 44, 83), io('out', 'Mostrar total', 78, 64), end(78, 88)],
    edges: { start: 'init', init: 'check', 'check:yes': 'add', 'check:no': 'out', add: 'inc', inc: 'check', out: 'end' },
    routes: { inc: [[17, 83], [17, 43]], 'check:no': [[78, 43]] },
    samples: [{ input: { N: 0 }, output: [0] }, { input: { N: 4 }, output: [10] }, { input: { N: 1 }, output: [1] }],
    operations: { init: s => Object.assign(s, { total: 0, i: 1 }), check: s => s.i <= s.N, add: assign('total', s => s.total + s.i), inc: assign('i', s => s.i + 1), out: output(s => s.total) }
  },
  {
    title: 'Tres intentos', topic: 'Un bucle con dos salidas', stage: 'Desafíos', kind: 'graph',
    mission: 'Un juego permite adivinar un código en tres intentos. Empieza con intentos = 0. Si aciertas, muestra «Abierto» y termina. Si fallas, suma un intento. Tras tres fallos, muestra «Cerrado».',
    instruction: 'Conecta el retorno por fallo, la salida por acierto y la salida por límite de intentos.',
    hint: 'Solo la rama No de «¿Código correcto?» incrementa el contador. Al agotarse los intentos hay que ir directamente a «Cerrado».',
    explanation: 'El bucle puede terminar antes de agotar los intentos. El contador evita que se pida un cuarto código.',
    height: 560,
    nodes: [start(46, 6), process('init', 'intentos ← 0', 46, 19), decision('check', '¿intentos < 3?', 46, 36), io('read', 'Leer código', 46, 51), decision('code', '¿Código correcto?', 46, 67), process('inc', 'intentos ← intentos + 1', 20, 84), io('lose', 'Mostrar «Cerrado»', 80, 46), io('win', 'Mostrar «Abierto»', 80, 75), end(80, 93)],
    edges: { start: 'init', init: 'check', 'check:yes': 'read', 'check:no': 'lose', read: 'code', 'code:yes': 'win', 'code:no': 'inc', inc: 'check', lose: 'end', win: 'end' },
    routes: { inc: [[5, 84], [5, 36]], 'check:no': [[80, 36]], lose: [[96, 46], [96, 93]] },
    samples: [{ input: { códigos: [5, 7] }, output: ['Abierto'] }, { input: { códigos: [1, 2, 3, 7] }, output: ['Cerrado'] }, { input: { códigos: [1, 2, 7] }, output: ['Abierto'] }],
    operations: { init: assign('tries', () => 0), check: s => s.tries < 3, read: assign('code', s => s.códigos[s.tries]), code: s => s.code === 7, inc: assign('tries', s => s.tries + 1), win: show('Abierto'), lose: show('Cerrado') }
  },
  {
    title: 'Misión final: marcador', topic: 'Bucle con decisión interna', stage: 'Desafíos', kind: 'graph',
    mission: 'Lee todas las puntuaciones de un torneo hasta encontrar −1. Las puntuaciones de 50 o más suman un clasificado. Al final, muestra cuántas se han clasificado. El −1 sirve para terminar la lectura.',
    instruction: 'Construye el circuito completo. Tanto una puntuación clasificada como una que se queda por debajo deben llevar a la siguiente lectura.',
    hint: 'Lee el primer dato antes del rombo del −1. Si sigue el torneo, usa otro rombo para decidir si sumas. Los dos caminos vuelven al bloque de lectura.',
    explanation: 'El −1 es un valor centinela. Un rombo decide si se repite el bucle y otro decide si la puntuación incrementa el contador.',
    height: 560,
    nodes: [start(47, 6), process('init', 'clasificados ← 0', 47, 19), io('read', 'Leer puntuación', 47, 34), decision('more', '¿Puntuación ≠ −1?', 47, 51), decision('pass', '¿Puntuación ≥ 50?', 47, 70), process('inc', 'clasificados ← clasificados + 1', 38, 89), io('out', 'Mostrar clasificados', 80, 65), end(80, 88)],
    edges: { start: 'init', init: 'read', read: 'more', 'more:yes': 'pass', 'more:no': 'out', 'pass:yes': 'inc', 'pass:no': 'read', inc: 'read', out: 'end' },
    routes: { 'more:no': [[80, 51]], 'pass:no': [[19, 70], [19, 34]], inc: [[7, 89], [7, 28], [47, 28]] },
    samples: [
      { input: { puntuaciones: [-1] }, output: [0] },
      { input: { puntuaciones: [50, 20, 70, -1, 99] }, output: [2] },
      { input: { puntuaciones: [49, 50, -1] }, output: [1] }
    ],
    operations: {
      init: s => Object.assign(s, { count: 0, index: 0 }),
      read: s => { s.score = s.puntuaciones[s.index++] },
      more: s => s.score !== -1, pass: s => s.score >= 50, inc: assign('count', s => s.count + 1),
      out: output(s => s.count)
    }
  }
]

function assign(key, value) {
  return state => { state[key] = value(state) }
}

function output(value) {
  return (state, results) => { results.push(value(state)) }
}

function show(message) {
  return output(() => message)
}
