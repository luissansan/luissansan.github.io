import { BACKGROUNDS, FRAMES, resolveAvatarId } from './cosmetics.js'
import { normalizeDisplayName } from './display-name.js'
import { normalizeSessionSeconds } from './presence.js?v=ranking-sesion'
import { TITLE_IDS } from './rewards.js'

// La etiqueta ALU- se muestra cuando el alumno aún no ha elegido un nombre.
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ234567'
const ALIAS_PATTERN = /^ALU-[A-HJ-NP-Z2-7]{4}$/

export const PUBLIC_FIELDS = ['alias', 'avatar', 'frame', 'background', 'title', 'level', 'stars', 'sessionSeconds']

export const SAMPLE_CLASS = [
  { alias: 'ALU-K4M2', avatar: 'barba', frame: 'doble', background: 'vinoteca', title: 'maestro', level: 6, stars: 22, accumulatedSeconds: 99999 },
  { alias: 'ALU-Q2PN', avatar: 'boina', frame: 'burdeos', background: 'abismo', title: 'arquitecto', level: 6, stars: 18, accumulatedSeconds: 10 },
  { alias: 'ALU-7HCD', avatar: 'gafas', frame: 'fino', background: 'noche', title: 'aprendiz', level: 4, stars: 16, accumulatedSeconds: 50000 },
  { alias: 'ALU-BR2T', avatar: 'bigote', frame: 'ninguno', background: 'marino', title: '', level: 3, stars: 20, accumulatedSeconds: 1 }
]

function whole(value, min, max) {
  const number = Math.floor(Number(value))
  if (!Number.isFinite(number)) return min
  return Math.min(max, Math.max(min, number))
}

export function anonymousAlias(uid) {
  let hash = 2166136261
  const text = String(uid ?? '')
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  let code = ''
  for (let index = 0; index < 4; index += 1) {
    code += ALPHABET[Math.abs(hash) % ALPHABET.length]
    hash = Math.imul(hash, 16777619) + index + 1
  }
  return 'ALU-' + code
}

function known(list, id, fallback) {
  return list.some(item => item.id === id) ? id : fallback
}

export function toPublicEntry(source = {}, uid = '') {
  const rawAlias = typeof source.alias === 'string' ? source.alias : ''
  const alias = ALIAS_PATTERN.test(rawAlias) ? rawAlias : anonymousAlias(uid || 'aula')
  const title = TITLE_IDS.includes(source.title) ? source.title : ''
  return {
    alias,
    avatar: resolveAvatarId(source.avatar),
    frame: known(FRAMES, source.frame, 'ninguno'),
    background: known(BACKGROUNDS, source.background, 'marino'),
    title,
    level: whole(source.level, 1, 30),
    stars: whole(source.stars, 0, 500),
    sessionSeconds: normalizeSessionSeconds(source.sessionSeconds)
  }
}

export function rankEntries(entries) {
  return entries.map(entry => {
    const pub = toPublicEntry(entry, entry.uid || '')
    const displayName = normalizeDisplayName(entry.displayName)
    if (displayName) pub.displayName = displayName
    if (entry.yours) pub.yours = true
    return pub
  }).sort((left, right) => {
    if (right.level !== left.level) return right.level - left.level
    if (right.stars !== left.stars) return right.stars - left.stars
    if (left.sessionSeconds !== right.sessionSeconds) return left.sessionSeconds - right.sessionSeconds
    return left.alias.localeCompare(right.alias, 'es')
  }).map(({ sessionSeconds: _, ...visible }) => visible)
}
