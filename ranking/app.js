import { composeAccount, loadSummary, publishStanding } from '../account-store.js?v=ranking-sesion'
import { openPage } from '../boot.js?v=ranking-sesion'
import { el, pageHero } from '../present.js?v=barra-v2'
import { SAMPLE_CLASS, rankEntries, toPublicEntry } from '../ranking.js?v=ranking-sesion'
import { rankRow } from './view.js'

const get = id => document.getElementById(id)

openPage({
  vista: 'ranking',
  get,
  conceal() { get('content').hidden = true },
  async run(ctx) {
    const [summary, displayName, rows] = await Promise.all([
      loadSummary(ctx),
      ctx.account.loadDisplayName().catch(() => ''),
      ctx.preview ? SAMPLE_CLASS : ctx.account.loadRank()
    ])
    if (ctx.isCurrent?.() === false) return
    const model = composeAccount(summary, ctx.stored.tasks, ctx.stored.wallet, ctx.stored.profile)
    const mine = toPublicEntry({
      avatar: model.profile.avatar,
      frame: model.profile.frame,
      background: model.profile.background,
      title: model.wallet.equippedTitle,
      level: model.view.level.level,
      stars: model.view.stars,
      sessionSeconds: rows.find(entry => entry.yours)?.sessionSeconds ?? ctx.stored.presence.sessionSeconds
    }, ctx.preview ? 'preview' : ctx.account.uid)
    mine.displayName = displayName
    mine.yours = true
    const ranked = rankEntries([mine, ...rows.filter(entry => !entry.yours)])
    const content = get('content')
    content.replaceChildren(pageHero(
      'RANKING',
      'Clase',
      'Primero el nivel y después las estrellas totales. Si coinciden, el desempate se aplica automáticamente.'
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
    list.append(...ranked.map(rankRow))
    content.append(list)
    content.hidden = false
    get('gate').hidden = true
    publishStanding(ctx, model)
  }
})
