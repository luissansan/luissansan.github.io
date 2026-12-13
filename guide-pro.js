export const GUIDE_PATTERNS = [
  {
    id: 'contador',
    title: 'Contador',
    summary: 'Lleva la cuenta de las vueltas. Cambia en cada repetición.',
    steps: [
      { type: 'process', text: 'i ← 1' },
      { type: 'decision', text: '¿i ≤ N?' },
      { type: 'process', text: 'i ← i + 1' }
    ],
    note: 'La flecha del incremento vuelve a la pregunta. Cuando i supera N, el flujo sale del bucle.'
  },
  {
    id: 'acumulador',
    title: 'Acumulador',
    summary: 'Guarda un resultado que crece, como una suma.',
    steps: [
      { type: 'process', text: 'suma ← 0' },
      { type: 'process', text: 'suma ← suma + valor' },
      { type: 'io', text: 'Mostrar suma' }
    ],
    note: 'El contador decide cuántas veces se repite. El acumulador conserva lo que se va calculando.'
  },
  {
    id: 'validacion',
    title: 'Validación de entrada',
    summary: 'No acepta un dato hasta que cumple la condición.',
    steps: [
      { type: 'io', text: 'Leer dato' },
      { type: 'decision', text: '¿Dato válido?' },
      { type: 'process', text: 'Usar dato' }
    ],
    note: 'Si la respuesta es No, la flecha vuelve a la lectura. El proceso solo se ejecuta por el Sí.'
  },
  {
    id: 'centinela',
    title: 'Bucle con centinela',
    summary: 'El bucle termina al leer un valor acordado, por ejemplo −1.',
    steps: [
      { type: 'io', text: 'Leer dato' },
      { type: 'decision', text: '¿Dato ≠ −1?' },
      { type: 'process', text: 'Tratar dato' }
    ],
    note: 'Hay que leer una vez antes de preguntar. Dentro del Sí se trata el dato y se vuelve a leer.'
  }
]

export function openGuide() {
  let dialog = document.getElementById('guide-pro')
  if (!dialog) {
    dialog = document.createElement('dialog')
    dialog.id = 'guide-pro'
    dialog.setAttribute('aria-labelledby', 'guide-pro-title')
    const body = document.createElement('div')
    body.className = 'dialog-body guide-pro'
    const form = document.createElement('form')
    form.method = 'dialog'
    const close = document.createElement('button')
    close.className = 'btn-flat close'
    close.type = 'submit'
    close.setAttribute('aria-label', 'Cerrar guía')
    close.textContent = '×'
    form.append(close)
    const title = document.createElement('h2')
    title.id = 'guide-pro-title'
    title.textContent = 'Guía PRO de patrones'
    const intro = document.createElement('p')
    intro.textContent = 'Cuatro patrones de los diagramas de flujo de TIC I. No hay animación: son esquemas para consultar mientras resuelves un reto.'
    const list = document.createElement('div')
    list.className = 'pattern-list'
    for (const pattern of GUIDE_PATTERNS) {
      const card = document.createElement('article')
      card.className = 'pattern-card'
      const heading = document.createElement('h3')
      heading.textContent = pattern.title
      const summary = document.createElement('p')
      summary.textContent = pattern.summary
      const flow = document.createElement('div')
      flow.className = 'pattern-flow'
      pattern.steps.forEach((step, index) => {
        const shape = document.createElement('span')
        shape.className = 'shape ' + step.type
        shape.textContent = step.text
        flow.append(shape)
        if (index < pattern.steps.length - 1) {
          const arrow = document.createElement('span')
          arrow.className = 'pattern-arrow'
          arrow.setAttribute('aria-hidden', 'true')
          arrow.textContent = '↓'
          flow.append(arrow)
        }
      })
      const note = document.createElement('p')
      note.className = 'pattern-note'
      note.textContent = pattern.note
      card.append(heading, summary, flow, note)
      list.append(card)
    }
    body.append(form, title, intro, list)
    dialog.append(body)
    document.body.append(dialog)
  }
  if (!dialog.open) dialog.showModal()
}
