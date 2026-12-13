export const MAX_DISPLAY_NAME = 40

const DISPLAY_NAME = /^\p{L}[\p{L}\p{M} .’'-]*[\p{L}\p{M}.]$/u

export function normalizeDisplayName(value) {
  if (typeof value !== 'string') return ''
  const name = value.normalize('NFC').trim().replace(/ +/g, ' ')
  return name.length <= MAX_DISPLAY_NAME && DISPLAY_NAME.test(name) ? name : ''
}
