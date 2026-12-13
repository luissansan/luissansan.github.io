// Datos de ejemplo solo para localhost. No hay alumnado real.
export const SESSION_LABEL = 'Mi sesión'
export const SESSION_DETAIL = 'Sesión del aula activa. El progreso se guarda en tu cuenta. Cierra la sesión antes de cerrar el navegador.'

export const LOCAL_PANEL_PROGRESS = {
  circuito: {
    levels: { l1: 3, l2: 2, l3: 2, l4: 2, l5: 2, l6: 2, l7: 1 }
  }
}

export const LOCAL_GAME_PROGRESS = { l1: 3, l2: 2, l3: 2, l4: 1 }

export function isLocalPreview(name) {
  const host = location.hostname
  const local = host === 'localhost' || host === '127.0.0.1' || host === '::1' || host === '[::1]'
  if (!local) return false
  return new URLSearchParams(location.search).get('vista') === name
}
