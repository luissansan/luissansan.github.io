// Los nombres de archivo pueden diferir de los IDs persistidos.
export function avatarImage(id) {
  const file = id === 'gafas' ? 'gafas-rosas' : id
  return `<img class="avatar-image" src="/avatar-${file}.png" alt="" width="256" height="256">`
}
