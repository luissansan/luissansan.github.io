import { composeAccount, loadSummary, publishStanding } from '../account-store.js?v=salida-libre'
import { openPage } from '../boot.js?v=salida-libre'
import { el, pageHero, portrait, titleName } from '../present.js?v=barra-v2'
import { trackPresence } from '../presence-client.js'
import { formatCount } from '../progress.js?v=salida-libre'
import { SAMPLE_CLASS, rankEntries, toPublicEntry } from '../ranking.js?v=perfil-nombre'

const get = id => document.getElementById(id)

openPage({
  vista: 'ranking',
  get,
  conceal() { get('content').hidden = true },
  async run(ctx) {
    const [summary, displayName] = await Promise.all([
      loadSummary(ctx), ctx.account.loadDisplayName().catch(() => '')
    ])
    const model = composeAccount(summary, ctx.stored.tasks, ctx.stored.wallet, ctx.stored.profile)
    const mine = toPublicEntry({
      avatar: model.profile.avatar,
      frame: model.profile.frame,
      background: model.profile.background,
      title: model.wallet.equippedTitle,
      level: model.view.level.level,
      stars: model.view.stars
    }, ctx.preview ? 'preview' : ctx.account.uid)
    mine.displayName = displayName
    mine.yours = true
    const extras = ctx.preview
      ? SAMPLE_CLASS.map(entry => toPublicEntry(entry))
      : (await ctx.account.loadRank()).filter(entry => !entry.yours)
    const ranked = rankEntries([mine, ...extras])
    const content = get('content')
    content.replaceChildren(pageHero(
      'RANKING',
      'Clase',
      'Primero el nivel. Si coincide, las estrellas totales. El tiempo de uso no forma parte de este ranking.'
    ))
    const reminder = el('p', 'logout-reminder')
    reminder.append(
      el('strong', '', 'Cierra la sesión antes de cerrar el navegador.'),
      document.createTextNode(' En un ordenador compartido, abre Mi sesión y pulsa Cerrar sesión.')
    )
    content.append(reminder)
    if (ctx.account.notice) content.append(el('p', 'cloud-notice', ctx.account.notice))
    const you = el('p', 'muted-line', 'Puedes cambiar tu nombre visible en Mi sesión → Mi perfil.')
    content.append(you)
    const list = el('ol', 'rank-list')
    ranked.forEach((entry, index) => {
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
      list.append(item)
    })
    content.append(list)
    content.hidden = false
    get('gate').hidden = true
    trackPresence(ctx.account, ctx.stored.presence)
    publishStanding(ctx, model)
  }
})
