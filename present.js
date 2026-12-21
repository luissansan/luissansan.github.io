import { avatarMarkup } from './cosmetics.js'
import { rewardById } from './rewards.js'

export function el(tag, className, text) {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text != null) node.textContent = text
  return node
}

export function installHeaderNav(get, preview = false) {
  const actions = get('header-actions')
  const nav = el('nav', 'header-nav')
  nav.setAttribute('aria-label', 'Navegación principal')
  const shopLink = el('a', 'btn outlined button', 'Tienda')
  shopLink.href = preview ? '/recompensas/?vista=tienda' : '/recompensas/'
  if (location.pathname.startsWith('/recompensas/')) shopLink.setAttribute('aria-current', 'page')
  const profileLink = el('a', 'btn outlined button', 'Mi perfil')
  profileLink.href = preview ? '/perfil/?vista=perfil' : '/perfil/'
  if (location.pathname.startsWith('/perfil/')) profileLink.setAttribute('aria-current', 'page')
  const logout = el('button', 'btn outlined button secondary', 'Cerrar sesión')
  logout.id = 'logout'
  logout.type = 'button'
  if (preview) logout.onclick = () => { location.href = '/' }
  nav.append(shopLink, profileLink, logout)
  actions.append(nav)

  const logoutNotice = el('p', 'shell header-notice')
  logoutNotice.setAttribute('role', 'alert')
  actions.parentElement.after(logoutNotice)

  function setSignedIn(signedIn) {
    profileLink.hidden = !signedIn
    logout.hidden = !signedIn
    logoutNotice.textContent = ''
  }
  setSignedIn(preview)
  return { logout, logoutNotice, setSignedIn }
}

export function meter(label, value, unit, tone) {
  const article = el('article', 'meter ' + (tone || ''))
  article.append(el('span', 'meter-label', label))
  const strong = document.createElement('strong')
  strong.append(document.createTextNode(value), document.createTextNode(' '), el('small', '', unit))
  article.append(strong)
  return article
}

export function portrait(profile, compact) {
  const node = el('div', 'portrait frame-' + profile.frame + (compact ? ' compact' : ''))
  node.innerHTML = avatarMarkup(profile.avatar)
  return node
}

export function pageHero(kicker, title, text) {
  const section = el('section', 'page-hero card-panel')
  const eyebrow = el('p', 'eyebrow')
  const beacon = el('span', 'beacon')
  beacon.setAttribute('aria-hidden', 'true')
  eyebrow.append(beacon, document.createTextNode(kicker))
  section.append(eyebrow, el('h1', '', title), el('p', '', text))
  return section
}

export function formatWhen(iso) {
  if (!iso) return 'Fecha registrada en la cuenta'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return 'Fecha registrada en la cuenta'
  return new Intl.DateTimeFormat('es', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

export function titleName(id) {
  if (!id) return 'Sin título equipado'
  return rewardById(id)?.title || 'Sin título equipado'
}
