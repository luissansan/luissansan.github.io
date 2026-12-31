import { el } from '../present.js?v=barra-v3'
import { eventLabel } from './engine.js?v=plano-guia'

export function createStage({ stage, sprites, caption, step, readout }) {
  const nodes = new Map()

  function line(label, value) {
    const line = el('div')
    line.append(el('dt', '', label), el('dd', '', value))
    return line
  }

  return function paint({ state, signal }, frame, total) {
    stage.dataset.backdrop = state.backdrop
    caption.textContent = state.caption
    const visible = Object.values(state.actors).filter(actor => actor.visible && actor.id !== 'stage')
    const labels = []
    const locals = []
    for (const [key, node] of nodes) {
      if (!visible.some(actor => actor.instance === key)) {
        node.remove()
        nodes.delete(key)
      }
    }
    for (const actor of visible) {
      const label = actor.label + (actor.clone ? ' ' + actor.clone : '')
      labels.push(label + (actor.speech ? ' («' + actor.speech + '»)' : ''))
      if (!nodes.has(actor.instance)) {
        const node = el('div', 'plano-sprite')
        node.dataset.sprite = actor.instance
        node.dataset.object = actor.id
        node.append(el('span', 'plano-symbol', actor.icon), el('span', '', label), el('span', 'plano-speech'))
        sprites.append(node)
        nodes.set(actor.instance, node)
      }
      const node = nodes.get(actor.instance)
      node.style.setProperty('--x', actor.x + '%')
      node.style.setProperty('--y', actor.y + '%')
      node.dataset.tone = actor.tone
      node.lastElementChild.textContent = actor.speech ?? ''
      node.lastElementChild.hidden = !actor.speech
      if (Object.keys(actor.local).length) {
        locals.push(label + ' · ' + Object.entries(actor.local).map(([name, value]) => name + ' = ' + value).join(', '))
      }
    }
    const [event, target] = signal ?? []
    const clicked = target ? state.actors[target] : null
    const source = event ? eventLabel(event) + (clicked ? ' · ' + clicked.label + (clicked.clone ? ' ' + clicked.clone : '') : '') : frame + 1 === total ? 'Fin de la prueba' : 'El proyecto sigue en marcha'
    step.textContent = 'Paso ' + (frame + 1) + ' / ' + total + ' · ' + source
    const lines = [line('En escena', labels.join(' · ') || 'Ningún objeto visible')]
    if (state.caption) lines.push(line('Texto en pantalla', state.caption))
    if (Object.keys(state.shared).length) lines.push(line('Para todos', Object.entries(state.shared).map(([name, value]) => name + ' = ' + value).join(' · ')))
    if (locals.length) lines.push(line('De cada objeto', locals.join(' · ')))
    if (state.actions.length) lines.push(line('Lo que pasó', state.actions.map(action => action.actor + ' · ' + action.text).join(' | ')))
    if (state.messages.length) lines.push(line('Mensajes', state.messages.map(message => '«' + message + '»').join(' → ')))
    readout.replaceChildren(...lines)
  }
}
