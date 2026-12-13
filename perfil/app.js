import { composeAccount, loadSummary, publishStanding } from '../account-store.js?v=perfil-nombre'
import { openPage } from '../boot.js?v=perfil-nombre'
import {
  AVATARS, BACKGROUNDS, FRAMES, buyCosmetic, cosmeticReason
} from '../cosmetics.js'
import { MAX_DISPLAY_NAME, normalizeDisplayName } from '../display-name.js'
import { el, meter, portrait, titleName } from '../present.js'
import { trackPresence } from '../presence-client.js'
import { formatCount } from '../progress.js'
import { anonymousAlias } from '../ranking.js?v=perfil-nombre'
import { REWARDS, equipTitle, reasonText, redeemReward } from '../rewards.js'

const get = id => document.getElementById(id)

openPage({
  vista: 'perfil',
  get,
  conceal() { get('content').hidden = true },
  async run(ctx) {
    const [summary, loadedName] = await Promise.all([
      loadSummary(ctx), ctx.account.loadDisplayName().catch(() => null)
    ])
    if (ctx.isCurrent?.() === false) return
    let model = composeAccount(summary, ctx.stored.tasks, ctx.stored.wallet, ctx.stored.profile)
    let displayName = loadedName ?? ''
    let busy = false
    let status = loadedName === null ? 'No se pudo cargar el nombre del ranking.' : ''
    const content = get('content')
    const alias = anonymousAlias(ctx.account.uid)
    const nameDialog = get('display-name-dialog')
    const nameForm = get('display-name-form')
    const nameField = get('display-name')
    const nameStatus = get('display-name-status')
    const saveNameButton = get('save-display-name')
    const cancelNameButton = get('cancel-display-name')
    nameField.maxLength = MAX_DISPLAY_NAME

    function situation() {
      return {
        xp: model.view.xp,
        stars: model.view.stars,
        completed: model.summary.games[0]?.completed ?? 0,
        now: new Date().toISOString()
      }
    }

    function profileHeader() {
      const view = model.view
      const profile = model.profile
      const card = el('section', 'profile-summary card-panel bg-' + profile.background)
      card.setAttribute('aria-labelledby', 'profile-name')
      const cover = el('div', 'profile-cover')
      cover.setAttribute('aria-hidden', 'true')

      const header = el('div', 'profile-header')
      const identity = el('div', 'profile-name-group')
      const name = el('h1', '', displayName || alias)
      name.id = 'profile-name'
      identity.append(name)
      if (displayName) identity.append(el('p', 'profile-alias', alias))
      if (model.wallet.equippedTitle) identity.append(el('p', 'title-chip', titleName(model.wallet.equippedTitle)))
      const edit = el('button', 'btn filled button primary', 'Editar nombre')
      edit.type = 'button'
      edit.id = 'edit-display-name'
      edit.setAttribute('aria-haspopup', 'dialog')
      edit.setAttribute('aria-controls', nameDialog.id)
      edit.onclick = () => {
        nameField.value = displayName
        nameField.removeAttribute('aria-invalid')
        nameStatus.textContent = ''
        nameDialog.showModal()
      }
      header.append(portrait(profile), identity, edit)

      const balance = el('div', 'profile-stats')
      balance.dataset.level = String(view.level.level)
      balance.dataset.stars = String(view.stars)
      balance.dataset.availableStars = String(view.availableStars)
      balance.append(
        meter('Nivel', String(view.level.level), '', 'level'),
        meter('Retos superados', formatCount(model.summary.games[0]?.completed ?? 0), '', 'xp'),
        meter('Estrellas totales', formatCount(view.stars), '★', 'stars')
      )
      card.append(cover, header, balance)
      return card
    }

    function paint() {
      const profile = model.profile
      content.replaceChildren(profileHeader())
      if (ctx.account.notice) content.append(el('p', 'cloud-notice', ctx.account.notice))
      if (status) {
        const live = el('p', 'shop-status', status)
        live.setAttribute('role', 'status')
        content.append(live)
      }
      const sections = el('div', 'profile-sections')
      sections.setAttribute('role', 'navigation')
      sections.setAttribute('aria-label', 'Secciones de tu perfil')
      const appearanceLink = el('a', 'btn-flat', 'Aspecto')
      appearanceLink.href = '#aspecto'
      const achievementsLink = el('a', 'btn-flat', 'Títulos e insignias')
      achievementsLink.href = '#logros'
      sections.append(appearanceLink, achievementsLink)
      const appearance = el('div', 'profile-appearance')
      appearance.id = 'aspecto'
      appearance.append(
        el('h2', '', 'Aspecto'),
        el('p', 'profile-wallet', formatCount(model.view.availableStars) + ' ★ disponibles para personalizar tu perfil'),
        lookSection('Avatar', AVATARS, profile.avatar),
        lookSection('Marco', FRAMES, profile.frame),
        lookSection('Fondo', BACKGROUNDS, profile.background)
      )
      const achievements = statusSection()
      achievements.id = 'logros'
      content.append(sections, appearance, achievements)
      content.hidden = false
      get('gate').hidden = true
    }

    function lookSection(title, items, selected) {
      const section = el('section', 'shop-group')
      section.append(el('h3', '', title))
      const grid = el('div', 'look-grid')
      for (const item of items) {
        const owned = model.profile.owned.includes(item.id)
        const button = el('button', 'look-option')
        button.type = 'button'
        button.dataset.act = 'buy'
        button.dataset.id = item.id
        button.disabled = busy
        button.setAttribute('aria-pressed', item.id === selected ? 'true' : 'false')
        if (item.color) {
          const swatch = el('span', 'swatch')
          swatch.style.background = item.color
          button.append(swatch)
        } else if (AVATARS.some(avatar => avatar.id === item.id)) {
          button.append(portrait({ avatar: item.id, frame: 'ninguno' }, true))
        } else if (FRAMES.some(frame => frame.id === item.id)) {
          button.append(portrait({ avatar: model.profile.avatar, frame: item.id }, true))
        }
        const name = el('span', 'look-name', item.title)
        const price = el('span', 'look-price', owned ? (item.id === selected ? 'Equipado' : 'Elegir') : (item.cost ? item.cost + ' ★' : 'Incluido'))
        button.append(name, price)
        grid.append(button)
      }
      section.append(grid)
      return section
    }

    function statusSection() {
      const section = el('section', 'shop-group profile-achievements')
      section.append(el('h2', '', 'Títulos e insignias'))
      const grid = el('div', 'shop-grid')
      for (const reward of REWARDS.filter(item => item.kind === 'title' || item.kind === 'badge')) {
        grid.append(statusCard(reward))
      }
      const link = el('a', 'btn outlined button secondary', 'Ir a la tienda')
      link.href = '/recompensas/'
      section.append(grid, link)
      return section
    }

    function statusCard(reward) {
      const owned = model.wallet.owned.includes(reward.id)
      const article = el('article', 'shop-card card-panel')
      article.append(el('p', 'eyebrow', reward.kind === 'title' ? 'TÍTULO' : 'INSIGNIA'))
      article.append(el('h3', '', reward.title))
      article.append(el('p', 'milestone', 'Hito · ' + reward.milestone))
      if (!owned) {
        const outcome = redeemReward(model.wallet, reward.id, situation())
        article.append(el('p', 'muted-line', outcome.ok ? 'Puedes canjearla en la tienda.' : reasonText(outcome.error)))
        return article
      }
      article.append(el('p', 'owned-line', 'Conseguida'))
      if (reward.kind === 'title') {
        const equipped = model.wallet.equippedTitle === reward.id
        const button = el('button', 'btn outlined button secondary', equipped ? 'Quitar título' : 'Equipar')
        button.type = 'button'
        button.dataset.act = equipped ? 'clear' : 'equip'
        button.dataset.id = reward.id
        button.disabled = busy
        article.append(button)
      }
      return article
    }

    cancelNameButton.onclick = () => nameDialog.close()
    nameDialog.oncancel = event => {
      if (saveNameButton.disabled) event.preventDefault()
    }
    nameForm.onsubmit = async event => {
      event.preventDefault()
      if (saveNameButton.disabled) return
      const normalized = normalizeDisplayName(nameField.value)
      if (nameField.value.trim() && !normalized) {
        nameField.setAttribute('aria-invalid', 'true')
        nameStatus.textContent = 'Escribe un nombre de 2 a 40 caracteres. Puedes usar letras, espacios, guiones y puntos.'
        nameField.focus()
        return
      }
      nameField.removeAttribute('aria-invalid')
      nameStatus.textContent = 'Guardando…'
      saveNameButton.disabled = true
      cancelNameButton.disabled = true
      try {
        displayName = await ctx.account.saveDisplayName(normalized)
        nameDialog.close()
        if (ctx.isCurrent?.() === false) return
        status = displayName ? 'Nombre actualizado en el ranking.' : 'El ranking volverá a mostrar tu alias del aula.'
        paint()
        get('edit-display-name').focus()
      } catch {
        nameStatus.textContent = 'No se pudo guardar el nombre. Vuelve a intentarlo.'
      } finally {
        saveNameButton.disabled = false
        cancelNameButton.disabled = false
      }
    }

    content.addEventListener('click', async event => {
      const button = event.target.closest('button[data-act]')
      if (!button || busy) return
      const { act, id } = button.dataset
      if (act === 'equip' || act === 'clear') {
        const outcome = equipTitle(model.wallet, act === 'clear' ? '' : id)
        if (!outcome.ok) return
        busy = true
        const saved = await ctx.account.saveWallet(outcome.wallet)
        model = composeAccount(summary, model.tasks, saved.wallet, model.profile)
        busy = false
        status = 'Título actualizado. Las estrellas no cambian.'
        paint()
        publishStanding(ctx, model)
        return
      }
      const outcome = buyCosmetic(model.profile, id, model.view.stars)
      if (!outcome.ok) {
        status = cosmeticReason(outcome.error)
        paint()
        return
      }
      busy = true
      const saved = await ctx.account.saveProfile(outcome.profile)
      model = composeAccount(summary, model.tasks, model.wallet, saved.profile)
      busy = false
      status = outcome.charged
        ? 'Aspecto guardado. Sigues con ' + formatCount(model.view.stars) + ' estrellas totales y el nivel ' + model.view.level.level + '.'
        : 'Aspecto equipado. No se han gastado estrellas.'
      paint()
      publishStanding(ctx, model)
    })

    paint()
    trackPresence(ctx.account, ctx.stored.presence)
    publishStanding(ctx, model)
  }
})
