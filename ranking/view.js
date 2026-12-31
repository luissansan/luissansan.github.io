import { el, portrait, titleName } from '../present.js?v=barra-v3'
import { formatCount } from '../progress.js?v=bloques-escena'

export function rankRow(entry, index) {
  const item = el('li', 'rank-row card-panel' + (entry.yours ? ' rank-you' : ''))
  item.append(el('span', 'rank-place', String(index + 1)))
  item.append(portrait({
    avatar: entry.avatar,
    frame: entry.frame,
    background: entry.background
  }, true))
  const copy = el('div', 'rank-copy')
  copy.append(el('h2', '', entry.displayName || entry.alias))
  if (entry.displayName) copy.append(el('p', 'rank-alias', entry.alias))
  if (entry.yours) copy.append(el('p', 'owned-line', 'Tú'))
  if (entry.title) copy.append(el('p', 'title-chip', titleName(entry.title)))
  item.append(copy)
  const scores = el('div', 'rank-scores')
  scores.append(el('span', '', 'Nivel ' + entry.level))
  scores.append(el('span', '', formatCount(entry.stars) + ' ★'))
  item.append(scores)
  return item
}
