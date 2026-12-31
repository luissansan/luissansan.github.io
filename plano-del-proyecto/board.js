import { el } from '../present.js?v=barra-v3'
import { acceptsEvent, eventLabel } from './engine.js?v=plano-guia'

const DRAG_TYPE = 'application/x-circuito-tarjeta'
const SCOPE_LABELS = { global: 'Para todos los objetos', local: 'Solo para este objeto' }

function button(text, className = '') {
  const node = el('button', className, text)
  node.type = 'button'
  return node
}

export function createBoard({ cardsHost, objectsHost, slotsHost, selectionHost, countHost, onEdit }) {
  let level
  let design
  let selected
  let activeObject
  let review
  let locked = false

  const cardById = id => level.cards.find(card => card.id === id)
  const objectLabel = id => level.objects.find(object => object.id === id)?.label

  function place(id, event) {
    if (locked || !cardById(id) || !acceptsEvent(activeObject, event)) return
    design[id] = { ...design[id], object: activeObject.id, event }
    selected = level.cards.find(card => !design[card.id]?.event)?.id ?? id
    review = undefined
    draw()
    slotsHost.querySelectorAll('button')[level.events.filter(key => acceptsEvent(activeObject, key)).indexOf(event)]?.focus()
    onEdit()
  }

  function paintCards() {
    cardsHost.replaceChildren(...level.cards.map(card => {
      const current = design[card.id]
      const node = button('', 'plano-choice')
      node.dataset.card = card.id
      node.setAttribute('aria-pressed', String(selected === card.id))
      node.dataset.review = String(review === card.id)
      node.draggable = !locked
      node.onclick = () => {
        selected = card.id
        draw()
        cardsHost.querySelectorAll('button')[level.cards.indexOf(card)].focus()
      }
      node.ondragstart = event => {
        if (locked) return event.preventDefault()
        event.dataTransfer.setData(DRAG_TYPE, card.id)
        event.dataTransfer.effectAllowed = 'move'
      }
      const placement = current?.event ? objectLabel(current.object) + ' · ' + eventLabel(current.event) : 'Por colocar'
      const scope = card.variable ? ' · ' + (SCOPE_LABELS[current?.scope] ?? 'Elige alcance de «' + card.variable + '»') : ''
      node.append(el('span', '', card.text), el('small', '', placement + scope))
      return node
    }))
  }

  function paintSelection() {
    const card = cardById(selected)
    const picking = design[selected]
    selectionHost.replaceChildren(el('p', '', 'Tarjeta elegida · ' + card.text))
    if (card.variable) {
      const label = el('label', '', 'Alcance de «' + card.variable + '»')
      const select = el('select', 'browser-default')
      select.id = 'plano-scope'
      select.append(new Option('Elige el alcance', ''))
      for (const [value, text] of Object.entries(SCOPE_LABELS)) select.append(new Option(text, value))
      select.value = picking?.scope ?? ''
      select.onchange = () => {
        design[selected] = { ...picking, scope: select.value }
        review = undefined
        paintCards()
        onEdit()
      }
      label.append(select)
      selectionHost.append(label)
    }
    if (picking?.event) {
      const remove = button('Quitar asignación', 'btn outlined button plano-remove')
      remove.onclick = () => {
        design[selected] = { scope: picking.scope }
        review = undefined
        draw()
        cardsHost.querySelector('[aria-pressed="true"]').focus()
        onEdit()
      }
      selectionHost.append(remove)
    }
  }

  function selectObject(object) {
    activeObject = object
    for (const control of objectsHost.children) {
      control.setAttribute('aria-pressed', String(control.dataset.object === object.id))
    }
    paintSlots()
  }

  function paintObjects() {
    objectsHost.replaceChildren(...level.objects.map(object => {
      const control = button(object.label)
      control.dataset.object = object.id
      control.setAttribute('aria-pressed', String(activeObject.id === object.id))
      control.onclick = () => selectObject(object)
      control.ondragover = event => {
        if (locked || !event.dataTransfer.types.includes(DRAG_TYPE)) return
        event.preventDefault()
        if (activeObject !== object) selectObject(object)
      }
      return control
    }))
  }

  function paintSlots() {
    const events = level.events.filter(event => acceptsEvent(activeObject, event))
    slotsHost.replaceChildren(...events.map(event => {
      const slot = button('', 'plano-slot')
      slot.dataset.event = event
      slot.setAttribute('aria-label', activeObject.label + ' · ' + eventLabel(event))
      const occupants = level.cards.filter(card => design[card.id]?.object === activeObject.id && design[card.id]?.event === event)
      slot.append(el('strong', '', eventLabel(event)),
        el('small', '', occupants.length ? occupants.map(card => card.text).join(' · ') : 'Sin tarjetas'))
      slot.onclick = () => place(selected, event)
      slot.ondragover = drag => {
        if (locked || !drag.dataTransfer.types.includes(DRAG_TYPE)) return
        drag.preventDefault()
        drag.dataTransfer.dropEffect = 'move'
        slot.dataset.over = 'true'
      }
      slot.ondragleave = () => { delete slot.dataset.over }
      slot.ondrop = drag => {
        if (locked || !drag.dataTransfer.types.includes(DRAG_TYPE)) return
        drag.preventDefault()
        delete slot.dataset.over
        place(drag.dataTransfer.getData(DRAG_TYPE), event)
      }
      return slot
    }))
  }

  function draw() {
    countHost.textContent = level.cards.filter(card => design[card.id]?.event).length + ' / ' + level.cards.length + ' colocadas'
    paintCards()
    paintSelection()
    paintObjects()
    paintSlots()
  }

  return {
    mount(nextLevel, draft) {
      level = nextLevel
      design = draft
      selected = nextLevel.cards.find(card => !draft[card.id]?.event)?.id ?? nextLevel.cards[0].id
      activeObject = nextLevel.objects[0]
      review = undefined
      draw()
    },
    lock(next) {
      if (!level || locked === next) return
      locked = next
      for (const control of cardsHost.children) control.draggable = !locked
    },
    flag(id) {
      review = id
      if (id) selected = id
      draw()
    }
  }
}
