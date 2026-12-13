// Aspecto del perfil. Se paga con estrellas disponibles.
// Los títulos y las insignias no están aquí: son estatus por hitos y se canjean con puntos.

import { avatarImage } from './avatars.js'

export const AVATARS = [
  { id: 'cinta', title: 'Cinta verde', cost: 0, gender: 'f', label: 'Pelo largo y cinta verde' },
  { id: 'bigote', title: 'Bigote', cost: 0, gender: 'm', label: 'Pelo corto y bigote' },
  { id: 'gafas', title: 'Gafas rosas', cost: 4, gender: 'f', label: 'Moño y gafas rosas' },
  { id: 'gorra', title: 'Gorro gris', cost: 6, gender: 'm', label: 'Gorro gris' },
  { id: 'rizos', title: 'Pelo azul y rosa', cost: 8, gender: 'f', label: 'Pelo azul y rosa con pendientes' },
  { id: 'lentes', title: 'Gafas', cost: 4, gender: 'm', label: 'Gafas de montura oscura' },
  { id: 'boina', title: 'Sombrero', cost: 6, gender: 'f', label: 'Melena pelirroja y sombrero' },
  { id: 'barba', title: 'Barba', cost: 10, gender: 'm', label: 'Barba y pelo oscuro' }
]

export const DEFAULT_AVATAR = 'cinta'

// Perfiles y filas del ranking anteriores a estos retratos.
export const LEGACY_AVATARS = {
  nodo: 'cinta',
  terminal: 'bigote',
  rombo: 'cinta',
  bucle: 'bigote'
}

export const FRAMES = [
  { id: 'ninguno', title: 'Sin marco', cost: 0 },
  { id: 'fino', title: 'Marco fino', cost: 4 },
  { id: 'burdeos', title: 'Marco burdeos', cost: 8 },
  { id: 'doble', title: 'Marco doble', cost: 12 }
]

export const BACKGROUNDS = [
  { id: 'marino', title: 'Azul marino', cost: 0, color: '#111827' },
  { id: 'noche', title: 'Noche', cost: 3, color: '#090a10' },
  { id: 'abismo', title: 'Abismo', cost: 6, color: '#0c1323' },
  { id: 'vinoteca', title: 'Vinoteca', cost: 9, color: '#36182b' }
]

export const COSMETICS = [
  ...AVATARS.map(item => ({ ...item, slot: 'avatar' })),
  ...FRAMES.map(item => ({ ...item, slot: 'frame' })),
  ...BACKGROUNDS.map(item => ({ ...item, slot: 'background' }))
]

export const FREE_IDS = ['cinta', 'bigote', 'ninguno', 'marino']

export function cosmeticById(id) {
  return COSMETICS.find(item => item.id === id) ?? null
}

export function resolveAvatarId(id) {
  if (AVATARS.some(item => item.id === id)) return id
  return Object.hasOwn(LEGACY_AVATARS, id) ? LEGACY_AVATARS[id] : DEFAULT_AVATAR
}

export function emptyProfile() {
  return {
    spentStars: 0,
    owned: [...FREE_IDS],
    avatar: DEFAULT_AVATAR,
    frame: 'ninguno',
    background: 'marino'
  }
}

function whole(value, min, max) {
  const number = Math.floor(Number(value))
  if (!Number.isFinite(number)) return min
  return Math.min(max, Math.max(min, number))
}

export function normalizeProfile(input) {
  const source = input && typeof input === 'object' ? input : {}
  const owned = [...FREE_IDS]
  const legacy = []
  for (const id of source.owned ?? []) {
    if (Object.hasOwn(LEGACY_AVATARS, id)) {
      if (!legacy.includes(id)) legacy.push(id)
      continue
    }
    if (cosmeticById(id) && !owned.includes(id)) owned.push(id)
  }
  const pick = (slot, fallback) => {
    const id = source[slot]
    return owned.includes(id) && cosmeticById(id)?.slot === slot ? id : fallback
  }
  const avatarId = resolveAvatarId(source.avatar)
  const avatar = owned.includes(avatarId) && cosmeticById(avatarId)?.slot === 'avatar'
    ? avatarId
    : DEFAULT_AVATAR
  return {
    spentStars: whole(source.spentStars, 0, 100000),
    owned: [...owned, ...legacy],
    avatar,
    frame: pick('frame', 'ninguno'),
    background: pick('background', 'marino')
  }
}

export function profileForCloud(profile) {
  const clean = normalizeProfile(profile)
  return {
    spentStars: clean.spentStars,
    owned: clean.owned,
    avatar: clean.avatar,
    frame: clean.frame,
    background: clean.background
  }
}

export function availableStars(earnedStars, profile) {
  return Math.max(0, whole(earnedStars, 0, 100000) - normalizeProfile(profile).spentStars)
}

export function buyCosmetic(profile, id, earnedStars) {
  const current = normalizeProfile(profile)
  const item = cosmeticById(id)
  if (!item) return { ok: false, error: 'no-existe', profile: current }
  if (current.owned.includes(item.id)) {
    return { ok: true, profile: { ...current, [item.slot]: item.id }, charged: 0 }
  }
  if (availableStars(earnedStars, current) < item.cost) {
    return { ok: false, error: 'saldo', profile: current }
  }
  return {
    ok: true,
    charged: item.cost,
    profile: normalizeProfile({
      ...current,
      spentStars: current.spentStars + item.cost,
      owned: [...current.owned, item.id],
      [item.slot]: item.id
    })
  }
}

export function cosmeticReason(error) {
  return {
    saldo: 'No tienes estrellas disponibles suficientes.',
    'no-existe': 'Ese aspecto no está en el perfil.'
  }[error] ?? 'No se puede cambiar ahora.'
}

export function avatarMarkup(id) {
  return avatarImage(resolveAvatarId(id))
}

export function backgroundColor(id) {
  return BACKGROUNDS.find(item => item.id === id)?.color ?? BACKGROUNDS[0].color
}
