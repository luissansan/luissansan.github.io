const MAX_EVENTS = 48
const MAX_CLONES = 6

export function eventLabel(event) {
  if (event === 'flag') return 'Al hacer clic en la bandera verde'
  if (event === 'click') return 'Al hacer clic en este objeto'
  if (event === 'clone') return 'Al comenzar como clon'
  const [kind, value] = event.split(':')
  return kind === 'key' ? 'Al presionar «' + value + '»' : 'Al recibir «' + value + '»'
}

export function acceptsEvent(object, event) {
  return object.id !== 'stage' || (event !== 'click' && event !== 'clone')
}

export function referenceDesign(level) {
  return Object.fromEntries(level.cards.map(card => [card.id, { ...card.answer }]))
}

export function cardsToReview(level, design) {
  return level.cards.filter(card => {
    const placed = design[card.id]
    return !placed || placed.object !== card.answer.object || placed.event !== card.answer.event
      || (card.variable && placed.scope !== card.answer.scope)
  }).map(card => card.id)
}

export function reviewHint(card, placed) {
  if (!placed?.event) return 'Todavía no está colocada. Elige quién hace esa acción y cuándo empieza.'
  if (placed.object !== card.answer.object) return 'Ahora está en otro objeto. Mira quién hace esa acción en el ejemplo.'
  if (placed.event !== card.answer.event) return 'El objeto está bien. Mira qué pasa justo antes de esa acción.'
  return 'Revisa si ese dato se comparte en todo el juego o si cada copia guarda el suyo.'
}

function initialWorld(level) {
  return {
    actors: Object.fromEntries(level.objects.map(object => [object.id, {
      x: 50, y: 58, tone: 'sky', visible: true, ...object, instance: object.id, local: {}
    }])),
    shared: {},
    scopes: Object.fromEntries((level.sharedVariables ?? []).map(name => [name, 'global'])),
    backdrop: 'studio',
    caption: '',
    fired: [],
    messages: [],
    actions: []
  }
}

function bound(value, max) {
  return Math.max(7, Math.min(max, value))
}

// Los efectos son fragmentos predefinidos del reto. El plano solo decide dónde se disparan.
export function simulateDesign(level, design) {
  const state = initialWorld(level)
  const pending = []
  let processed = 0

  const vars = (actor, name) => state.scopes[name] === 'global' ? state.shared : actor.local
  const enqueue = (event, target) => pending.push({ event, target })

  function runEffects(actor, card, scope) {
    if (card.variable && (scope === 'global' || scope === 'local')) state.scopes[card.variable] = scope
    for (const [op, a, b] of card.effects) {
      switch (op) {
        case 'place': Object.assign(actor, { x: a, y: b }); break
        case 'move': Object.assign(actor, { x: bound(actor.x + a, 93), y: bound(actor.y + b, 86) }); break
        case 'show': actor.visible = true; break
        case 'hide': actor.visible = false; break
        case 'tone': actor.tone = a; break
        case 'toggle': actor.tone = actor.tone === a ? b : a; break
        case 'say': actor.speech = a; break
        case 'backdrop':
          if (actor.id === 'stage') state.backdrop = a
          break
        case 'caption':
          if (actor.id === 'stage') state.caption = a
          break
        case 'velocity': actor.motion = { dx: a, dy: b }; break
        case 'bounce': actor.motion = { dx: a, dy: b, reflect: true }; break
        case 'paddle': actor.rebound = a; break
        case 'set': vars(actor, a)[a] = b; break
        case 'add': {
          const values = vars(actor, a)
          values[a] = (values[a] ?? 0) + b
          break
        }
        case 'send':
          state.messages.push(a)
          enqueue('msg:' + a)
          break
        case 'spawn': {
          const template = state.actors[a]
          const count = Object.values(state.actors).filter(item => item.id === a).length - 1
          for (let n = 1; n <= b && count + n <= MAX_CLONES; n++) {
            const number = count + n
            const id = a + '#' + number
            state.actors[id] = { ...template, instance: id, clone: number, local: { ...template.local } }
            enqueue('clone', id)
          }
          break
        }
        case 'arrange':
          if (actor.clone) Object.assign(actor, { x: 24 + actor.clone * 17, y: a })
          break
        case 'capture': {
          if (!actor.clone || !actor.visible) break
          const energy = vars(actor, a)
          energy[a] = (energy[a] ?? 0) - 1
          actor.tone = 'rose'
          if (energy[a] === 0) {
            actor.visible = false
            const rescued = vars(actor, b)
            rescued[b] = (rescued[b] ?? 0) + 1
            if (rescued[b] === 3) {
              state.messages.push('fin')
              enqueue('msg:fin')
            }
          }
          break
        }
      }
    }
  }

  function flush() {
    while (pending.length && processed < MAX_EVENTS) {
      processed++
      const { event, target } = pending.shift()
      const actors = target ? [state.actors[target]].filter(Boolean) : Object.values(state.actors)
      for (const actor of actors) {
        if (actor.clone && event === 'flag') continue
        if (!acceptsEvent(actor, event) || (event === 'click' && !actor.visible)) continue
        for (const card of level.cards) {
          const placed = design[card.id]
          if (placed?.object !== actor.id || placed.event !== event) continue
          state.fired.push(card.id)
          state.actions.push({
            actor: actor.label + (actor.clone ? ' ' + actor.clone : ''), text: card.text
          })
          runEffects(actor, card, placed.scope)
        }
      }
    }
  }

  function animate() {
    for (const actor of Object.values(state.actors)) {
      if (!actor.visible || !actor.motion || actor.id === 'stage') continue
      const { dx, dy, reflect } = actor.motion
      let x = actor.x + dx
      let y = actor.y + dy
      const paddle = state.actors.paddle
      if (actor.rebound && paddle?.visible && dy > 0 && actor.y < paddle.y - 5
        && y >= paddle.y - 5 && Math.abs(x - paddle.x) <= 16) {
        actor.motion.dy *= -1
        y = paddle.y - 5
        const score = vars(actor, actor.rebound)
        score[actor.rebound] = (score[actor.rebound] ?? 0) + 1
      } else if (reflect && (y < 7 || y > 86)) actor.motion.dy *= -1
      if (reflect && (x < 7 || x > 93)) actor.motion.dx *= -1
      actor.x = bound(x, 93)
      actor.y = bound(y, 86)
    }
  }

  const frames = []
  for (const signal of level.timeline) {
    state.actions = []
    if (signal) {
      const [event, target] = signal
      enqueue(event, target)
      flush()
    }
    animate()
    frames.push({ signal, state: structuredClone(state) })
  }
  const review = cardsToReview(level, design)
  const success = review.length === 0 && pending.length === 0
  return { frames, review, success, stars: success ? 1 : 0 }
}
