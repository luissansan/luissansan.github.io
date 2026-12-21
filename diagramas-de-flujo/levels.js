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
    hint: 'Piensa qué necesita la consola antes de poder arrancar.',
    extraHint: 'El primer bloque después de «Inicio» es «Conectar el cable».',
    explanation: 'En una secuencia cada paso se ejecuta una vez y las flechas indican en qué orden.',
    cards: [start(), process('on', 'Encender la consola'), io('menu', 'Mostrar el menú'), process('plug', 'Conectar el cable'), end()],
    answer: ['start', 'plug', 'on', 'menu', 'end']
  },
  {
    title: 'Cada bloque, su forma', topic: 'Simbología', stage: 'Fundamentos', kind: 'symbols',
    mission: 'Un marcador de juego mezcla entradas, cálculos, salidas y decisiones. Ponle a cada acción el símbolo adecuado.',
    instruction: 'Elige una forma para cada bloque. Puedes consultar la guía de símbolos.',
    hint: 'Distingue los bloques que intercambian datos de los que hacen un cálculo o una comparación.',
    extraHint: '«Leer la puntuación» va en un paralelogramo. Busca qué otra acción también intercambia datos con el exterior.',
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
    hint: 'Compara cada puntuación con el umbral del rombo.',
    extraHint: 'En la prueba de 50 puntos se cumple el «mayor o igual». Sigue solo la flecha Sí del rombo para esa prueba.',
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
    hint: 'Comprueba el límite de edad antes de elegir una salida.',
    extraHint: 'Conecta la rama Sí de «¿Edad ≥ 16?» con «Mostrar «Acceso»». Usa una edad de 15 para revisar la otra rama.',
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
    hint: 'Comprueba si las dos condiciones tienen que cumplirse a la vez.',
    extraHint: 'Conecta el Sí de «¿Hay reserva?» con «¿Aforo libre?». Prueba qué pasa si falta la reserva.',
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
    hint: 'Anota la condición antes de entrar al cuerpo en cada vuelta.',
    extraHint: 'Después de mostrar 3, el incremento cambia vuelta a 4. La siguiente flecha desde el rombo sale por No.',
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
    hint: 'Comprueba por qué el robot sale tras la primera recarga.',
    extraHint: 'Cambia la salida de «energía ← energía + 2» para que apunte al rombo «¿energía < 6?».',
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
    hint: 'En cada vuelta distingue la suma del incremento.',
    extraHint: 'El Sí de «¿i ≤ N?» apunta primero a «total ← total + i». Con N = 0 el acumulador se muestra tal como se inicializó.',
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
    hint: 'Identifica cuándo termina por acierto y cuándo por agotar los intentos.',
    extraHint: 'Tras «intentos ← intentos + 1», vuelve a «¿intentos < 3?» antes de leer otro código.',
    explanation: 'El bucle puede terminar antes de agotar los intentos. El contador evita que se pida un cuarto código.',
    height: 560,
    nodes: [start(46, 6), process('init', 'intentos ← 0', 46, 19), decision('check', '¿intentos < 3?', 46, 36), io('read', 'Leer código', 46, 51), decision('code', '¿Código correcto?', 46, 67), process('inc', 'intentos ← intentos + 1', 20, 84), io('lose', 'Mostrar «Cerrado»', 80, 46), io('win', 'Mostrar «Abierto»', 80, 75), end(80, 93)],
    edges: { start: 'init', init: 'check', 'check:yes': 'read', 'check:no': 'lose', read: 'code', 'code:yes': 'win', 'code:no': 'inc', inc: 'check', lose: 'end', win: 'end' },
    routes: { inc: [[5, 84], [5, 36]], 'check:no': [[80, 36]], lose: [[96, 46], [96, 93]] },
    samples: [{ input: { códigos: [5, 7] }, output: ['Abierto'] }, { input: { códigos: [1, 2, 3, 7] }, output: ['Cerrado'] }, { input: { códigos: [1, 2, 7] }, output: ['Abierto'] }],
    operations: { init: assign('tries', () => 0), check: s => s.tries < 3, read: assign('code', s => s.códigos[s.tries]), code: s => s.code === 7, inc: assign('tries', s => s.tries + 1), win: show('Abierto'), lose: show('Cerrado') }
  },
  {
    title: 'Marcador del torneo', topic: 'Bucle con decisión interna', stage: 'Desafíos', kind: 'graph',
    mission: 'Lee todas las puntuaciones de un torneo hasta encontrar −1. Las puntuaciones de 50 o más suman un clasificado. Al final, muestra cuántas se han clasificado. El −1 sirve para terminar la lectura.',
    instruction: 'Construye el circuito completo. Tanto una puntuación clasificada como una que se queda por debajo deben llevar a la siguiente lectura.',
    hint: 'Decide si debes terminar la lectura antes de comparar con 50.',
    extraHint: 'Conecta el No de «¿Puntuación ≠ −1?» con «Mostrar clasificados». Así el centinela no vuelve al bucle.',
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
  },
  {
    title: 'El doble', topic: 'Construir una secuencia', stage: 'Construcción', kind: 'graph', builder: true,
    mission: 'Lee un número, calcula su doble y muestra el resultado.',
    hint: 'Distingue la entrada, el cálculo y la salida.',
    extraHint: 'Conecta «Leer n» con «doble ← n × 2». El bloque de salida tiene que usar el valor que acabas de calcular.',
    explanation: 'La secuencia pasa de la entrada al cálculo y del cálculo a la salida.',
    height: 420,
    nodes: [start(), io('out', 'Mostrar doble'), process('double', 'doble ← n × 2'), end(), io('read', 'Leer n')],
    edges: { start: 'read', read: 'double', double: 'out', out: 'end' },
    samples: [{ input: { n: 4 }, output: [8] }, { input: { n: -3 }, output: [-6] }],
    operations: { double: assign('double', s => s.n * 2), out: output(s => s.double) }
  },
  {
    title: 'Pulsera del evento', topic: 'Construir una decisión', stage: 'Construcción', kind: 'graph', builder: true,
    mission: 'Lee la edad de una persona. Si tiene 16 años o más, muestra «Pulsera azul». Si tiene menos, muestra «Pulsera blanca». Termina después de mostrar la pulsera.',
    hint: 'Dibuja una ruta por cada respuesta al rombo.',
    extraHint: 'La rama Sí de «¿Edad ≥ 16?» debe mostrar la pulsera azul. Usa 15 como caso de la rama restante.',
    explanation: 'La edad de 16 años pertenece a la rama Sí porque el rombo comprueba «mayor o igual».',
    height: 450,
    nodes: [
      start(), io('white', 'Mostrar «Pulsera blanca»'), decision('age', '¿Edad ≥ 16?'),
      io('read', 'Leer edad'), end(), io('blue', 'Mostrar «Pulsera azul»')
    ],
    edges: { start: 'read', read: 'age', 'age:yes': 'blue', 'age:no': 'white', blue: 'end', white: 'end' },
    samples: [{ input: { edad: 15 }, output: ['Pulsera blanca'] }, { input: { edad: 16 }, output: ['Pulsera azul'] }],
    operations: { age: s => s.edad >= 16, blue: show('Pulsera azul'), white: show('Pulsera blanca') }
  },
  {
    title: 'Descuento en la tienda', topic: 'Desvío y reunión de ramas', stage: 'Construcción', kind: 'graph', builder: true,
    mission: 'Lee el importe de una compra. Si llega a 50 €, aplica un descuento del 10 %. Si es menor, conserva el importe. Muestra el total a pagar con un máximo de dos decimales y termina.',
    instruction: 'Hay dos bloques de sobra. Déjalos en el menú lateral.',
    hint: 'Piensa qué operación se hace solo al alcanzar el umbral.',
    extraHint: 'Con 49 €, sal del rombo por No y conecta directamente con «Mostrar el total a pagar».',
    explanation: 'El descuento se calcula solo cuando corresponde. Ambas ramas acaban mostrando el importe que se debe pagar.',
    height: 465,
    nodes: [
      start(), process('surcharge', 'Subir el importe un 10 %'), io('read', 'Leer importe'), end(),
      io('out', 'Mostrar el total a pagar'), decision('check', '¿Importe ≥ 50 €?'),
      io('original', 'Mostrar el importe inicial'), process('discount', 'Descontar un 10 %')
    ],
    edges: { start: 'read', read: 'check', 'check:yes': 'discount', 'check:no': 'out', discount: 'out', out: 'end' },
    samples: [
      { input: { importe: 49 }, output: [49] }, { input: { importe: 50 }, output: [45] },
      { input: { importe: 57.35 }, output: [51.62] }
    ],
    operations: {
      read: assign('total', s => s.importe), check: s => s.total >= 50,
      discount: assign('total', s => Math.round(Math.round(s.total * 100) * 9 / 10) / 100),
      surcharge: assign('total', s => s.total * 1.1),
      out: output(s => Number(s.total.toFixed(2))), original: output(s => s.importe)
    }
  },
  {
    title: 'Cuenta de tres en tres', topic: 'Construir un bucle', stage: 'Construcción', kind: 'graph', builder: true,
    mission: 'Lee un entero N. Muestra los múltiplos positivos de 3 que no superen N, en orden. Empieza en 3 y avanza de tres en tres, comprobando el límite antes de mostrar cada valor. Si N es menor que 3, termina sin mostrar ningún número.',
    instruction: 'Hay tres bloques de sobra. El diagrama debe poder terminar aunque no entre en el bucle.',
    hint: 'Usa un caso con N menor que 3 para localizar la salida del bucle.',
    extraHint: 'Conecta el No de «¿múltiplo ≤ N?» directamente con Fin. La primera comprobación ya puede tomar esa rama.',
    explanation: 'El rombo se comprueba antes de cada salida. La suma de 3 pasa directamente al siguiente múltiplo.',
    height: 590,
    nodes: [
      start(), process('one', 'múltiplo ← 1'), decision('check', '¿múltiplo ≤ N?'), io('out', 'Mostrar múltiplo'),
      process('next', 'múltiplo ← múltiplo + 3'), io('limit', 'Mostrar N'), end(), io('read', 'Leer N'),
      process('advance', 'múltiplo ← múltiplo + 1'), process('init', 'múltiplo ← 3')
    ],
    edges: { start: 'read', read: 'init', init: 'check', 'check:yes': 'out', 'check:no': 'end', out: 'next', next: 'check' },
    samples: [{ input: { N: 2 }, output: [] }, { input: { N: 9 }, output: [3, 6, 9] }, { input: { N: 10 }, output: [3, 6, 9] }],
    operations: {
      one: assign('multiple', () => 1), init: assign('multiple', () => 3), check: s => s.multiple <= s.N,
      next: assign('multiple', s => s.multiple + 3), advance: assign('multiple', s => s.multiple + 1),
      out: output(s => s.multiple), limit: output(s => s.N)
    }
  },
  {
    title: 'El registro de préstamos', topic: 'Bucle, validación y dos contadores', stage: 'Construcción', kind: 'graph', builder: true,
    mission: 'La biblioteca quiere resumir una sesión de préstamos. Pon a cero los contadores de aceptados y rechazados. Lee una solicitud cada vez. Cada solicitud incluye si el carné es válido y cuántos libros tiene pendientes esa persona. El aviso «FIN» termina la lectura y no cuenta como solicitud.\n\n' +
      'Para cada solicitud, comprueba primero el carné. Si es inválido, suma un rechazo sin comprobar los libros. Si es válido, solo se admite el préstamo cuando tiene menos de 3 libros pendientes. Suma un aceptado o un rechazo según corresponda y vuelve a leer. Al recibir «FIN», muestra primero los aceptados y después los rechazados.',
    instruction: 'Hay cuatro bloques de sobra. Usa las pruebas para revisar el límite de libros y el aviso «FIN».',
    hint: 'Separa el aviso FIN de los datos de una solicitud normal.',
    extraHint: 'Conecta «¿Carné válido?» por Sí a «¿Libros < 3?». La condición «≤ 3» aceptaría una solicitud justo en el límite.',
    explanation: 'El aviso «FIN» sale del bucle sin tocar los contadores. El carné y el número de libros determinan qué contador sube en cada vuelta.',
    height: 840,
    nodes: [
      start(), process('reset', 'Poner rechazados a 0'), io('read', 'Leer solicitud'),
      decision('finish', '¿Solicitud = FIN?'), io('outRejected', 'Mostrar rechazados'), decision('inclusive', '¿Libros ≤ 3?'),
      decision('card', '¿Carné válido?'), process('accept', 'Sumar 1 a aceptados'), end(),
      decision('quota', '¿Libros < 3?'), process('reject', 'Sumar 1 a rechazados'), io('outTotal', 'Mostrar total de solicitudes'),
      process('init', 'Poner ambos contadores a 0'), io('outAccepted', 'Mostrar aceptados'),
      process('double', 'Sumar 2 a rechazados')
    ],
    edges: {
      start: 'init', init: 'read', read: 'finish', 'finish:yes': 'outAccepted', 'finish:no': 'card',
      'card:yes': 'quota', 'card:no': 'reject', 'quota:yes': 'accept', 'quota:no': 'reject',
      accept: 'read', reject: 'read', outAccepted: 'outRejected', outRejected: 'end'
    },
    samples: [
      { label: 'Sin solicitudes', input: { solicitudes: ['FIN'] }, output: [0, 0] },
      { label: 'Carné y límite', input: { solicitudes: [[true, 2], [true, 3], [false, 0], [true, 0], 'FIN'] }, output: [2, 2] },
      { label: 'Datos después de FIN', input: { solicitudes: [[false, 1], 'FIN', [true, 0]] }, output: [0, 1] }
    ],
    operations: {
      init: s => Object.assign(s, { index: 0, accepted: 0, rejected: 0 }),
      read: s => { s.request = s.solicitudes[s.index++] },
      finish: s => s.request === 'FIN', card: s => s.request[0], quota: s => s.request[1] < 3,
      inclusive: s => s.request[1] <= 3,
      accept: assign('accepted', s => s.accepted + 1), reject: assign('rejected', s => s.rejected + 1),
      double: assign('rejected', s => s.rejected + 2), reset: assign('rejected', () => 0),
      outAccepted: output(s => s.accepted), outRejected: output(s => s.rejected),
      outTotal: output(s => s.accepted + s.rejected)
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
