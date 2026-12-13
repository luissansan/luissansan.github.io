import { composeAccount, loadSummary, publishStanding } from '../account-store.js'
import { openPage } from '../boot.js'
import {
  AVATARS, BACKGROUNDS, FRAMES, buyCosmetic, cosmeticReason
} from '../cosmetics.js'
import { el, meter, pageHero, portrait, titleName } from '../present.js'
import { trackPresence } from '../presence-client.js'
import { formatCount } from '../progress.js'
import { REWARDS, equipTitle, reasonText, redeemReward } from '../rewards.js'

const get = id => document.getElementById(id)

openPage({
  vista: 'perfil',
  get,
  conceal() { get('content').hidden = true },
  async run(ctx) {
    const summary = await loadSummary(ctx)
    let model = composeAccount(summary, ctx.stored.tasks, ctx.stored.wallet, ctx.stored.profile)
    let busy = false
    let status = ''
    const content = get('content')

    function situation() {
      return {
        xp: model.view.xp,
        stars: model.view.stars,
        completed: model.summary.games[0]?.completed ?? 0,
        now: new Date().toISOString()
      }
    }

    function paint() {
      const view = model.view
      const profile = model.profile
      content.replaceChildren(pageHero(
        'PERFIL',
        'Tu aspecto',
        'Las estrellas cambian avatar, marco y fondo. Los títulos y las insignias son estatus por hitos.'
      ))
      if (ctx.account.notice) content.append(el('p', 'cloud-notice', ctx.account.notice))
      const card = el('section', 'identity card-panel bg-' + profile.background)
      card.append(portrait(profile))
      const copy = el('div', 'identity-copy')
      copy.append(el('p', 'title-chip', titleName(model.wallet.equippedTitle)))
      copy.append(el('p', 'muted-line', 'Sin nombre ni correo. En el ranking apareces con una etiqueta anónima.'))
      card.append(copy)
      content.append(card)
      const balance = el('section', 'balance card-panel')
      balance.dataset.level = String(view.level.level)
      balance.dataset.stars = String(view.stars)
      balance.dataset.availableStars = String(view.availableStars)
      const meters = el('div', 'meter-row')
      meters.append(meter('Estrellas disponibles', formatCount(view.availableStars), '★', 'stars'))
      meters.append(meter('Estrellas totales', formatCount(view.stars), '★', 'level'))
      meters.append(meter('Nivel', String(view.level.level), '', 'xp'))
      balance.append(el('p', 'economy-copy', 'Gastar estrellas no baja las estrellas totales ni el nivel. Los puntos de la tienda son otra moneda.'))
      balance.append(meters)
      if (status) {
        const live = el('p', 'shop-status', status)
        live.setAttribute('role', 'status')
        balance.append(live)
      }
      content.append(balance)
      content.append(lookSection('Avatar', AVATARS, profile.avatar))
      content.append(lookSection('Marco', FRAMES, profile.frame))
      content.append(lookSection('Color de fondo', BACKGROUNDS, profile.background))
      content.append(statusSection())
      content.hidden = false
      get('gate').hidden = true
    }

    function lookSection(title, items, selected) {
      const section = el('section', 'shop-group')
      section.append(el('h2', '', title))
      const grid = el('div', 'look-grid' + (title === 'Avatar' ? ' look-grid-avatars' : ''))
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
          button.append(portrait({ avatar: item.id, frame: 'ninguno' }))
        } else if (FRAMES.some(frame => frame.id === item.id)) {
          button.append(portrait({ avatar: model.profile.avatar, frame: item.id }))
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
      const section = el('section', 'shop-group')
      section.append(el('h2', '', 'Estatus por hitos'))
      section.append(el('p', 'muted-line', 'Los títulos y las insignias se canjean con puntos en la tienda cuando alcanzas el hito. Aquí no se pagan con estrellas.'))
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
