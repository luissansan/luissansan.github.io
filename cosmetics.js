// Aspecto del perfil. Se paga con estrellas disponibles.
// Los títulos y las insignias no están aquí: son estatus por hitos y se canjean con puntos.

export const AVATARS = [
  { id: 'nodo', title: 'Nodo', cost: 0, label: 'Bloque de proceso' },
  { id: 'terminal', title: 'Terminal', cost: 3, label: 'Inicio y fin' },
  { id: 'rombo', title: 'Rombo', cost: 6, label: 'Decisión' },
  { id: 'bucle', title: 'Bucle', cost: 10, label: 'Vuelta al paso anterior' }
]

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

export const FREE_IDS = ['nodo', 'ninguno', 'marino']

const SVGS = {
  nodo: '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="12" y="22" width="40" height="20" rx="4" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M32 22V10M32 42v12" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>',
  terminal: '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="10" y="22" width="44" height="20" rx="10" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M32 22V12M32 42v10" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>',
  rombo: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 8l22 24-22 24L10 32z" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/></svg>',
  bucle: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M18 24h22a10 10 0 010 20H24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/><path d="M24 36l-8 8 8 8" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>'
}

export function cosmeticById(id) {
  return COSMETICS.find(item => item.id === id) ?? null
}

export function emptyProfile() {
  return {
    spentStars: 0,
    owned: [...FREE_IDS],
    avatar: 'nodo',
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
  for (const id of source.owned ?? []) {
    if (cosmeticById(id) && !owned.includes(id)) owned.push(id)
  }
  const pick = (slot, fallback) => {
    const id = source[slot]
    return owned.includes(id) && cosmeticById(id)?.slot === slot ? id : fallback
  }
  return {
    spentStars: whole(source.spentStars, 0, 100000),
    owned,
    avatar: pick('avatar', 'nodo'),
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
  return SVGS[normalizeProfile({ avatar: id, owned: [id, ...FREE_IDS] }).avatar] ?? SVGS.nodo
}

export function backgroundColor(id) {
  return BACKGROUNDS.find(item => item.id === id)?.color ?? BACKGROUNDS[0].color
}
