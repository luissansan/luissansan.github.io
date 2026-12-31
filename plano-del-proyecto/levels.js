const FLAG = 'flag'
const CLICK = 'click'
const CLONE = 'clone'
const SPACE = 'key:espacio'
const LEFT = 'key:flecha izquierda'
const RIGHT = 'key:flecha derecha'
const GO = 'msg:salida'
const PLAY = 'msg:jugar'
const BEGIN = 'msg:inicio'
const END = 'msg:fin'

const stage = { id: 'stage', label: 'Escenario', icon: '▦' }
const sprite = (id, label, icon, x, y, tone = 'sky', visible = true) => ({ id, label, icon, x, y, tone, visible })
const card = (id, text, object, event, effects, variable, scope) => ({
  id, text, effects, variable, answer: { object, event, ...(scope ? { scope } : {}) }
})
const press = event => [event]
const click = object => [CLICK, object]
const wait = null

export const levels = [
  {
    title: 'El gato mensajero',
    brief: 'Al pulsar la bandera verde, aparece el gato. Si haces clic en él, se pone rosa y dice «¡Hola!».',
    skill: 'Un objeto · bandera y clic',
    hint: 'Fíjate en qué pasa al empezar y qué pasa cuando haces clic.',
    advanced: 'Un mismo clic puede poner en marcha más de una tarjeta.',
    objects: [sprite('cat', 'Gato', '🐾', 55, 62, 'sky', false)],
    events: [FLAG, CLICK],
    cards: [
      card('start', 'Aparecer al empezar.', 'cat', FLAG, [['place', 29, 62], ['show']]),
      card('greet', 'Decir «¡Hola!» al hacer clic en el gato.', 'cat', CLICK, [['say', '¡Hola!']]),
      card('pink', 'Ponerse rosa al hacer clic en el gato.', 'cat', CLICK, [['tone', 'rose']])
    ],
    timeline: [press(FLAG), wait, wait, click('cat'), wait, wait]
  },
  {
    title: 'Patrulla con flechas',
    brief: 'El explorador empieza en el centro. Usa las flechas del teclado para moverlo a un lado o al otro.',
    skill: 'Un objeto · teclado',
    hint: 'Cada flecha mueve al explorador hacia su lado.',
    advanced: 'Piensa qué pasa al empezar la partida y qué pasa cuando pulsas cada flecha.',
    objects: [sprite('scout', 'Explorador', '◆', 26, 62, 'mint')],
    events: [FLAG, LEFT, RIGHT],
    cards: [
      card('right', 'Moverse a la derecha.', 'scout', RIGHT, [['move', 16, 0]]),
      card('restart', 'Volver al centro al empezar una partida.', 'scout', FLAG, [['place', 50, 62]]),
      card('left', 'Moverse a la izquierda.', 'scout', LEFT, [['move', -16, 0]])
    ],
    timeline: [press(FLAG), wait, press(RIGHT), press(RIGHT), wait, press(LEFT), press(LEFT), wait]
  },
  {
    title: 'Lámpara de bolsillo',
    brief: 'La lámpara empieza apagada. Haz clic en ella para cambiar de encendida a apagada o al revés. Si pulsas la barra espaciadora, se apaga.',
    skill: 'Un objeto · tres eventos',
    hint: 'Cambiar la luz y apagarla son dos cosas distintas.',
    advanced: 'Fíjate en la demo. ¿Cómo está la lámpara justo después de pulsar la bandera?',
    objects: [sprite('lamp', 'Lámpara', '☼', 50, 51, 'gold')],
    events: [FLAG, CLICK, SPACE],
    cards: [
      card('safety', 'Apagar la luz con la barra espaciadora.', 'lamp', SPACE, [['tone', 'dim'], ['say', 'Apagada']]),
      card('toggle', 'Cambiar la luz cada vez que haces clic en la lámpara.', 'lamp', CLICK, [['toggle', 'gold', 'dim'], ['say', '']]),
      card('first', 'Empezar con la luz apagada.', 'lamp', FLAG, [['tone', 'dim'], ['say', '']])
    ],
    timeline: [press(FLAG), wait, click('lamp'), click('lamp'), wait, click('lamp'), wait, press(SPACE)]
  },
  {
    title: 'Pelota y raqueta',
    brief: 'Al empezar, el marcador empieza sin puntos y la pelota rebota. La flecha derecha mueve la raqueta. Cuando la pelota toca la raqueta, el juego anota un punto.',
    skill: 'Pelota, raqueta y escenario',
    sharedVariables: ['puntos'],
    hint: 'Pregunta qué hace cada cosa. ¿Qué rebota? ¿Qué se mueve con la flecha?',
    advanced: 'El marcador se prepara en el Escenario. La pelota vigila si toca la raqueta mientras se mueve.',
    objects: [stage, sprite('ball', 'Pelota', '●', 22, 24, 'gold'), sprite('paddle', 'Raqueta', '▬', 52, 74, 'mint')],
    events: [FLAG, RIGHT],
    cards: [
      card('moveRight', 'Mover la raqueta con la flecha derecha.', 'paddle', RIGHT, [['move', 12, 0]]),
      card('credit', 'Estar pendiente de si la pelota toca la raqueta y dar un punto cuando pase.', 'ball', FLAG, [['paddle', 'puntos']]),
      card('reset', 'Dejar el marcador sin puntos al empezar.', 'stage', FLAG, [['set', 'puntos', 0]]),
      card('bounce', 'Hacer que la pelota se mueva y rebote en los bordes.', 'ball', FLAG, [['bounce', 7, 11]])
    ],
    timeline: [press(FLAG), wait, press(RIGHT), wait, wait, wait, wait, wait, wait, wait]
  },
  {
    title: 'Cazadores de estrellas',
    brief: 'El juego empieza con un cielo de noche y una estrella. La flecha derecha mueve al explorador. Haz clic en el explorador para que hable o en la estrella para recogerla.',
    skill: 'Varios objetos · clic sobre cada uno',
    hint: 'Mira qué pasa al hacer clic en cada objeto.',
    advanced: 'Dos objetos pueden reaccionar a un clic de forma distinta. El Explorador habla y la Estrella desaparece.',
    objects: [stage, sprite('scout', 'Explorador', '◆', 25, 68, 'mint'), sprite('star', 'Estrella', '✦', 75, 38, 'gold', false)],
    events: [FLAG, RIGHT, CLICK],
    cards: [
      card('pick', 'Hacer que desaparezca la estrella al hacer clic en ella.', 'star', CLICK, [['hide']]),
      card('sky', 'Poner un cielo de noche al empezar.', 'stage', FLAG, [['backdrop', 'night']]),
      card('hop', 'Avanzar con la flecha derecha.', 'scout', RIGHT, [['move', 17, -4]]),
      card('shine', 'Mostrar la estrella al empezar.', 'star', FLAG, [['show']]),
      card('react', 'Decir «¡La veo!» al hacer clic en el explorador.', 'scout', CLICK, [['say', '¡La veo!']])
    ],
    timeline: [press(FLAG), wait, press(RIGHT), click('scout'), wait, press(RIGHT), click('star'), wait]
  },
  {
    title: 'Faro de bolsillo',
    brief: 'Al empezar, se ve el mar y el barco está en el puerto. Haz clic en el faro para encenderlo. Usa la flecha derecha para mover el barco y haz clic en él para que se despida.',
    skill: 'Escenario, faro y barco',
    hint: 'Distingue lo que cambia en el fondo de lo que hace cada objeto.',
    advanced: 'En este juego, el Faro y el Barco hacen cosas distintas cuando pulsas sobre ellos.',
    objects: [stage, sprite('lamp', 'Faro', '☼', 75, 34, 'dim'), sprite('boat', 'Barco', '▲', 57, 72, 'sky')],
    events: [FLAG, RIGHT, CLICK],
    cards: [
      card('sail', 'Mover el barco con la flecha derecha.', 'boat', RIGHT, [['move', 16, 0]]),
      card('sea', 'Poner el mar de fondo y mostrar «Puerto» al empezar.', 'stage', FLAG, [['backdrop', 'sea'], ['caption', 'Puerto']]),
      card('light', 'Encender el faro al hacer clic en él.', 'lamp', CLICK, [['tone', 'gold'], ['say', '¡Luz!']]),
      card('harbour', 'Poner el barco en el puerto al empezar.', 'boat', FLAG, [['place', 22, 72]]),
      card('bye', 'Decir «¡Hasta luego!» al hacer clic en el barco.', 'boat', CLICK, [['say', '¡Hasta luego!']])
    ],
    timeline: [press(FLAG), wait, click('lamp'), wait, press(RIGHT), press(RIGHT), click('boat'), press(RIGHT)]
  },
  {
    title: 'Salida para la carrera',
    brief: 'El corredor espera en la línea de salida. Si haces clic en él, dice «¡Listo!». La barra espaciadora envía el mensaje «salida». Cuando llega, aparece la pista y el corredor se pone en marcha.',
    skill: 'Un mensaje pone en marcha la carrera',
    hint: 'Piensa en un aviso: alguien lo envía y otros reaccionan cuando les llega.',
    advanced: 'Vuelve a ver la demo. Hay dos cosas que esperan a que llegue el mensaje «salida».',
    objects: [stage, sprite('runner', 'Corredor', '◆', 18, 68, 'mint')],
    events: [FLAG, SPACE, CLICK, GO],
    cards: [
      card('race', 'Hacer que el corredor corra al recibir «salida».', 'runner', GO, [['velocity', 10, 0]]),
      card('wait', 'Mostrar «En espera» al empezar.', 'stage', FLAG, [['caption', 'En espera']]),
      card('signal', 'Enviar «salida» desde el Escenario al pulsar la barra espaciadora.', 'stage', SPACE, [['send', 'salida']]),
      card('track', 'Poner la pista de fondo y mostrar «¡Ya!» al recibir «salida».', 'stage', GO, [['backdrop', 'track'], ['caption', '¡Ya!']]),
      card('line', 'Poner al corredor en la línea de salida al empezar.', 'runner', FLAG, [['place', 27, 68]]),
      card('ready', 'Decir «¡Listo!» al hacer clic en el corredor.', 'runner', CLICK, [['say', '¡Listo!']])
    ],
    timeline: [press(FLAG), wait, click('runner'), press(SPACE), wait, wait, wait, wait]
  },
  {
    title: 'Tres actos bajo el telón',
    brief: 'Primero se lee «Introducción». Al hacer clic en el botón, sale el mensaje «jugar» y empieza la función. Al pulsar la barra espaciadora, el personaje se va y envía «fin». Entonces aparece el final.',
    skill: 'Mensajes · inicio, juego y fin',
    hint: 'Piensa en lo que pasa primero, después y al final.',
    advanced: 'Cuando llega «jugar», fíjate en el Personaje y en el fondo. Cuando llega «fin», fíjate en qué texto aparece.',
    objects: [stage, sprite('button', 'Botón', '▶', 18, 79, 'rose'), sprite('actor', 'Personaje', '✧', 47, 61, 'mint', false)],
    events: [FLAG, CLICK, SPACE, PLAY, END],
    cards: [
      card('launch', 'Enviar «jugar» al hacer clic en el botón.', 'button', CLICK, [['send', 'jugar']]),
      card('last', 'Poner el fondo final y mostrar «Fin» cuando llega «fin».', 'stage', END, [['backdrop', 'night'], ['caption', 'Fin']]),
      card('intro', 'Mostrar «Introducción» al empezar.', 'stage', FLAG, [['caption', 'Introducción']]),
      card('appear', 'Hacer que el personaje aparezca y avance cuando llega «jugar».', 'actor', PLAY, [['show'], ['velocity', 6, 0]]),
      card('perform', 'Poner el teatro de fondo y mostrar «En escena» cuando llega «jugar».', 'stage', PLAY, [['backdrop', 'theatre'], ['caption', 'En escena']]),
      card('exit', 'Hacer que el personaje se vaya y envíe «fin» al pulsar la barra espaciadora.', 'actor', SPACE, [['hide'], ['send', 'fin']]),
      card('welcome', 'Decir «¡Empieza la función!» cuando llega «jugar».', 'actor', PLAY, [['say', '¡Empieza la función!']])
    ],
    timeline: [press(FLAG), wait, click('button'), wait, wait, wait, press(SPACE), wait]
  },
  {
    title: 'PRO · Semillero de clones',
    brief: 'El Escenario lleva el total de plantas. Espacio hace que el Jardinero cree tres clones de Semilla. Cada clon aparece con edad propia en 0. Al pulsar un brote, solo ese brote envejece.',
    skill: 'Clones · contador global y estado por clon',
    hint: 'Una variable mide el conjunto. Otra describe a un solo brote.',
    advanced: 'El total debe sumar desde los clones y verse en el Escenario. La edad debe cambiar solo en el clon pulsado.',
    objects: [stage, sprite('keeper', 'Jardinero', '◆', 18, 75, 'mint'), sprite('seed', 'Semilla', '♣', 55, 55, 'mint', false)],
    events: [FLAG, SPACE, CLICK, CLONE],
    cards: [
      card('grow', 'Sumar 1 a la edad del brote pulsado y cambiar su color.', 'seed', CLICK, [['add', 'edad', 1], ['tone', 'gold']]),
      card('clone', 'Crear tres clones de Semilla al pulsar espacio.', 'keeper', SPACE, [['spawn', 'seed', 3]]),
      card('total', 'Al arrancar, poner «plantadas» a 0 y preparar el jardín.', 'stage', FLAG, [['set', 'plantadas', 0], ['backdrop', 'garden']], 'plantadas', 'global'),
      card('birth', 'Al nacer un clon, colocarlo, mostrarlo, poner su «edad» en 0 y sumar una planta al total.', 'seed', CLONE,
        [['arrange', 48], ['show'], ['set', 'edad', 0], ['add', 'plantadas', 1]], 'edad', 'local')
    ],
    timeline: [press(FLAG), wait, press(SPACE), wait, click('seed#1'), wait, click('seed#2'), wait]
  },
  {
    title: 'PRO · Rescate de luciérnagas',
    brief: 'La Campana envía «inicio» al pulsarla. El Escenario abre el bosque y crea tres clones de Luciérnaga. Cada clon necesita dos clics para rescatarse. El marcador es común. Al rescatar las tres, se envía «fin».',
    skill: 'Clones, mensajes y alcance de variables',
    hint: 'Separa la salud de cada clon del total de rescates de toda la partida.',
    advanced: 'Si varios clones comparten energía, pulsar uno afecta al siguiente. El Escenario sí necesita leer el contador común para toda la partida.',
    objects: [stage, sprite('bell', 'Campana', '◈', 19, 76, 'gold'), sprite('fly', 'Luciérnaga', '✦', 53, 38, 'mint', false)],
    events: [FLAG, CLICK, BEGIN, CLONE, END],
    cards: [
      card('wake', 'Enviar «inicio» al pulsar la Campana.', 'bell', CLICK, [['send', 'inicio']]),
      card('ready', 'Reiniciar «rescatadas» a 0 y mostrar «Pulsa la campana».', 'stage', FLAG,
        [['set', 'rescatadas', 0], ['caption', 'Pulsa la campana']], 'rescatadas', 'global'),
      card('catch', 'Al pulsar una luciérnaga, restar energía. Si llega a 0, rescatarla, sumar al total y avisar con «fin» al llegar a tres.', 'fly', CLICK,
        [['capture', 'energia', 'rescatadas']]),
      card('launch', 'Al recibir «inicio», cambiar al bosque y crear tres clones de Luciérnaga.', 'stage', BEGIN,
        [['backdrop', 'garden'], ['caption', 'Rescate en marcha'], ['spawn', 'fly', 3]]),
      card('born', 'Colocar y mostrar cada clon recién creado con «energia» a 2.', 'fly', CLONE,
        [['arrange', 45], ['show'], ['set', 'energia', 2]], 'energia', 'local'),
      card('finish', 'Mostrar «Rescate completado» y cambiar el fondo al recibir «fin».', 'stage', END,
        [['backdrop', 'night'], ['caption', 'Rescate completado']])
    ],
    timeline: [press(FLAG), wait, click('bell'), wait, click('fly#1'), click('fly#2'), click('fly#1'),
      click('fly#3'), click('fly#2'), click('fly#3'), wait]
  }
].map((level, index) => ({ ...level, id: 'l' + (index + 1) }))
