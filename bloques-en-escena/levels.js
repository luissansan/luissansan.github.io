const point = (x, y) => ({ x, y })
const marks = coordinates => coordinates.map(([x, y]) => point(x, y))
const avatar = (id, x, y, direction) => ({ id, label: id === 'a' ? 'Explorador A' : 'Robot B', x, y, direction })
const target = (actor, x, y, direction) => ({ actor, x, y, direction })
const flag = actor => ({ actor, event: 'flag' })
const receive = (actor, message) => ({ actor, event: 'receive', message })
const transmission = (actor, message, name, value, x, y) => ({ actor, message, name, value, position: point(x, y) })
const relayTarget = (actor, x, y, message) => ({ actor, x, y, message })

export const levels = [
  {
    title: 'Un punto en el plano',
    prompt: 'Lleva a A a la meta en (120, 60). Usa una coordenada absoluta.',
    hint: 'X cambia la posición horizontal. Y crece hacia arriba.',
    advanced: 'Usa «Ir a x / y» una sola vez. La meta está 120 a la derecha y 60 por encima del origen.',
    actors: { a: avatar('a', -180, -120, 0) },
    goals: [target('a', 120, 60)], optimal: 1, palette: ['go', 'point', 'move']
  },
  {
    title: 'Rumbo a la derecha',
    prompt: 'Sin teletransportarte, lleva a A de (−180, −60) a (120, −60). Termina mirando a la derecha.',
    hint: 'Apuntar cambia la orientación. Mover avanza desde la posición actual.',
    advanced: 'En Scratch, 90° apunta a la derecha. Calcula la distancia restando la x inicial a la x final.',
    actors: { a: avatar('a', -180, -60, 0) },
    goals: [target('a', 120, -60, 90)], optimal: 2, palette: ['point', 'move']
  },
  {
    title: 'Escalera de fichas',
    prompt: 'Recoge las cuatro fichas de la escalera y acaba en (−60, 0). Cada peldaño consiste en avanzar hacia la derecha y subir 60.',
    hint: 'Busca dos peldaños iguales y agrupa las instrucciones que se repiten.',
    advanced: 'Dentro de «Repetir», tras avanzar hacia arriba, recupera el rumbo de 90° para el siguiente peldaño.',
    actors: { a: avatar('a', -180, -120, 90) },
    coins: marks([[-120, -120], [-120, -60], [-60, -60], [-60, 0]]),
    goals: [target('a', -60, 0)], optimal: 5, palette: ['move', 'point', 'turn', 'repeat']
  },
  {
    title: 'La vuelta al cuadrado',
    prompt: 'Recoge las fichas del perímetro y vuelve a (−120, −120). Los lados miden 120 pasos y las fichas se recogen al pasar sobre ellas.',
    hint: 'Los cuatro lados miden lo mismo. Combina un avance y un giro.',
    advanced: 'Empieza hacia la derecha. Después de cada lado gira −90° para recorrer el cuadrado en sentido antihorario.',
    actors: { a: avatar('a', -120, -120, 90) },
    coins: marks([[-60, -120], [0, -120], [0, -60], [0, 0], [-60, 0], [-120, 0], [-120, -60]]),
    goals: [target('a', -120, -120)], optimal: 3, palette: ['point', 'move', 'turn', 'repeat']
  },
  {
    title: 'Un muro en el camino',
    prompt: 'Avanza 60 desde la salida y usa «Si» para detectar el muro delante. Rodéalo por arriba y llega a (120, 60). El sensor mira hasta 60 pasos.',
    hint: 'Haz la comprobación una vez que estés a una casilla del muro.',
    advanced: 'En la rama verdadera, gira hacia arriba y avanza una casilla. Desde ahí puedes volver a mirar a la derecha.',
    actors: { a: avatar('a', -180, 0, 90) },
    walls: marks([[-60, 0]]), goals: [target('a', 120, 60)], optimal: 6,
    palette: ['move', 'point', 'if'], conditions: ['wall'], checks: ['if:wall:true']
  },
  {
    title: 'La trampa del pasillo',
    prompt: 'Avanza de 60 en 60 hasta tocar la meta (120, 60). Dentro de «Repetir hasta que», usa «Si … si no»: si detectas una trampa a 60 pasos o menos, sube una casilla y recupera el rumbo; si no, avanza.',
    hint: 'La condición del bucle es la meta. La del condicional es la trampa.',
    advanced: 'Comprueba que vuelves a mirar a la derecha justo después del desvío de una casilla.',
    actors: { a: avatar('a', -180, 0, 90) },
    traps: marks([[0, 0]]), goals: [target('a', 120, 60)], optimal: 6,
    palette: ['move', 'point', 'ifElse', 'until'], conditions: ['trap', 'goal'],
    checks: ['ifElse:trap:true', 'ifElse:trap:false', 'until:goal:true']
  },
  {
    title: 'Cada vez más lejos',
    prompt: 'Recoge tres fichas avanzando 60, 120 y 180 pasos. Guarda el tamaño del avance en «pasos» y auméntalo en 60 después de cada movimiento. Debe acabar en 240.',
    hint: 'El mismo bloque de movimiento puede leer un valor distinto en cada vuelta.',
    advanced: 'Inicializa «pasos» antes del bucle. Dentro usa «Mover los pasos de una variable» antes de sumar 60.',
    actors: { a: avatar('a', -180, -60, 90) },
    coins: marks([[-120, -60], [0, -60], [180, -60]]),
    variables: { pasos: 0 }, targets: { pasos: 240 }, stepPattern: [60, 120, 180], goals: [target('a', 180, -60)], optimal: 4,
    palette: ['move', 'moveVar', 'repeat', 'set', 'add']
  },
  {
    title: 'La puerta de las tres llaves',
    prompt: 'Recoge una llave en cada avance de 60 y suma 1 a «llaves». Si llaves es igual a 3, abre la compuerta y sigue hasta (180, 0).',
    hint: 'Las fichas del escenario y la variable son cosas distintas. El programa actualiza el contador.',
    advanced: 'Tras salir del bucle, comprueba «llaves = 3» para abrir la puerta. Desde la última llave te separan 180 pasos de la meta.',
    actors: { a: avatar('a', -180, 0, 90) },
    coins: marks([[-120, 0], [-60, 0], [0, 0]]), gate: { ...point(60, 0), actor: 'a', coins: 3, name: 'llaves', value: 3 },
    variables: { llaves: 0 }, targets: { llaves: 3 }, counter: 'llaves', goals: [target('a', 180, 0)], optimal: 6,
    palette: ['move', 'repeat', 'set', 'add', 'if', 'open'], conditions: ['equals'], checks: ['if:equals:true']
  },
  {
    title: 'PRO · Señal de apertura',
    prompt: 'A debe llegar al interruptor (0, 60), poner «energia» a 1 y enviar «listo». B espera en su guion «Al recibir», verifica la energía, abre la compuerta y llega a (180, −60).',
    hint: 'Selecciona B para editar el guion que arranca al recibir «listo».',
    advanced: 'Actualiza «energia» antes de enviar el mensaje. B lee esa variable dentro de «Si» y abre desde esa rama.',
    actors: { a: avatar('a', -180, 60, 90), b: avatar('b', -180, -60, 90) },
    scripts: [flag('a'), receive('b', 'listo')], messages: ['listo', 'relevo'],
    switch: { ...point(0, 60), actor: 'a' }, gate: { ...point(0, -60), actor: 'b', coins: 0, name: 'energia', value: 1 },
    variables: { energia: 0 }, targets: { energia: 1 },
    goals: [target('a', 0, 60), relayTarget('b', 180, -60, 'listo')], optimal: 6,
    palette: ['move', 'set', 'send', 'open', 'if'], conditions: ['equals'], checks: ['if:equals:true'],
    protocol: [transmission('a', 'listo', 'energia', 1, 0, 60)]
  },
  {
    title: 'PRO · El relevo sincronizado',
    prompt: 'A recoge tres llaves, las cuenta y pisa el interruptor (0, 60). Envía «listo». B comprueba «llaves = 3», abre y llega a su meta (180, −60). Entonces pone «relevo» a 1 y envía «relevo». Al recibirlo, A avanza a (120, 60).',
    hint: 'A necesita dos guiones. La bandera inicia el recorrido y el mensaje de B inicia el tramo final.',
    advanced: 'Pon «enviar relevo» después del avance de B, dentro de la rama que verifica las tres llaves. Prepara el receptor de A con el mismo mensaje.',
    actors: { a: avatar('a', -180, 60, 90), b: avatar('b', -180, -60, 90) },
    scripts: [flag('a'), receive('a', 'relevo'), receive('b', 'listo')], messages: ['listo', 'relevo'],
    coins: marks([[-120, 60], [-60, 60], [0, 60]]).map(coin => ({ ...coin, actor: 'a' })),
    switch: { ...point(0, 60), actor: 'a' }, gate: { ...point(0, -60), actor: 'b', coins: 3, name: 'llaves', value: 3 },
    variables: { llaves: 0, relevo: 0 }, targets: { llaves: 3, relevo: 1 }, counter: 'llaves',
    goals: [relayTarget('a', 120, 60, 'relevo'), relayTarget('b', 180, -60, 'listo')], optimal: 10,
    palette: ['move', 'repeat', 'set', 'add', 'send', 'open', 'if'], conditions: ['equals'], checks: ['if:equals:true'],
    protocol: [transmission('a', 'listo', 'llaves', 3, 0, 60), transmission('b', 'relevo', 'relevo', 1, 180, -60)]
  }
].map((level, index) => ({
  id: 'l' + (index + 1), coins: [], walls: [], traps: [], conditions: [], checks: [], variables: {},
  targets: {}, messages: [], protocol: [], scripts: [flag('a')], ...level
}))
