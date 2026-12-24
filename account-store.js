import { emptyProfile, normalizeProfile, profileForCloud } from './cosmetics.js'
import { normalizeDisplayName } from './display-name.js'
import { TOPICS, aggregateTopics, normalizeProgress } from './progress.js?v=bloques-escena'
import { MAX_SEGMENT_SECONDS, emptyPresence, normalizePresence, normalizeSessionSeconds } from './presence.js?v=ranking-sesion'
import { LOCAL_PANEL_PROGRESS } from './preview.js'
import { toPublicEntry } from './ranking.js?v=ranking-sesion'
import { accountStanding, emptyWallet, normalizeWallet, redeemReward, useAdvancedHint, walletForCloud } from './rewards.js?v=salida-libre'
import { emptyTasks, normalizeTasks, taskBonus } from './tasks.js'

export const LOCAL_NOTICE = 'Las reglas nuevas de Firestore todavía no están publicadas. Recompensas, tareas y perfil se guardan en este navegador hasta que se publiquen.'
export const PREVIEW_NOTICE = 'Vista de ejemplo. No hay sesión real ni datos de alumnado.'

const STORAGE_PREFIX = 'circuito-cuenta-v1'

function storageKey(preview, uid) {
  return preview ? STORAGE_PREFIX : STORAGE_PREFIX + ':' + uid
}

function readLocal(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null')
  } catch {
    return null
  }
}

function writeLocal(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // El navegador puede impedir guardar. La pantalla sigue usable.
  }
}

function denied(error) {
  return error?.code === 'permission-denied'
}

function bundle(wallet, tasks, profile, presence) {
  return {
    wallet: normalizeWallet(wallet),
    tasks: normalizeTasks(tasks),
    profile: normalizeProfile(profile),
    presence: { ...normalizePresence(presence), sessionSeconds: normalizeSessionSeconds(presence?.sessionSeconds) }
  }
}

function keepHintBalance(wallet, current) {
  return {
    ...wallet,
    spentHintPoints: current.spentHintPoints,
    consumables: { ...wallet.consumables, hint: current.consumables.hint }
  }
}

export function createAccount({ preview = false, session = null, user = null } = {}) {
  const uid = preview ? 'preview' : user?.uid || ''
  const key = storageKey(preview, uid)
  let degraded = preview
  let notice = preview ? PREVIEW_NOTICE : ''
  let state = bundle(emptyWallet(), emptyTasks(), emptyProfile(), emptyPresence())

  function remember(next) {
    state = next
    writeLocal(key, next)
    return state
  }

  function localState() {
    const saved = readLocal(key) || {}
    return bundle(saved.wallet, saved.tasks, saved.profile, saved.presence)
  }

  function degrade(next = state) {
    degraded = true
    notice = LOCAL_NOTICE
    return remember(next)
  }

  async function load() {
    if (preview || !session || !user) {
      notice = preview ? PREVIEW_NOTICE : notice
      return remember(localState())
    }
    try {
      const rewardDoc = await session.readPlayerDoc(user, ['rewards', 'state'])
      if (!rewardDoc) await session.ensurePlayerDoc(user, ['rewards', 'state'], walletForCloud(emptyWallet()))
      const taskDoc = await session.readPlayerDoc(user, ['tasks', 'state'])
      if (!taskDoc) await session.ensurePlayerDoc(user, ['tasks', 'state'], emptyTasks())
      const profileDoc = await session.readPlayerDoc(user, ['profile', 'state'])
      if (!profileDoc) await session.ensurePlayerDoc(user, ['profile', 'state'], profileForCloud(emptyProfile()))
      const presenceDoc = await session.readPlayerDoc(user, ['presence', 'state'])
      if (!presenceDoc) {
        await session.ensurePlayerDoc(user, ['presence', 'state'], {
          accumulatedSeconds: 0,
          lastMark: 'enter',
          markAt: 'SERVER'
        })
      }
      const [rewards, tasks, profile, presence, claims] = await Promise.all([
        session.readPlayerDoc(user, ['rewards', 'state']),
        session.readPlayerDoc(user, ['tasks', 'state']),
        session.readPlayerDoc(user, ['profile', 'state']),
        session.readPlayerDoc(user, ['presence', 'state']),
        session.readGradeClaims(user)
      ])
      const cloud = bundle({ ...rewards, claims }, tasks, profile, presence)
      const local = localState()
      const cloudEmpty = cloud.wallet.spentPoints === 0 && cloud.wallet.owned.length === 0
        && cloud.wallet.claims.length === 0 && cloud.tasks.claimed.length === 0
        && cloud.profile.spentStars === 0
      const localBusy = local.wallet.spentPoints > 0 || local.wallet.owned.length > 0
        || local.wallet.claims.length > 0 || local.tasks.claimed.length > 0
        || local.profile.spentStars > 0
      if (cloudEmpty && localBusy) {
        const saved = await writeCloud({ ...local, presence: cloud.presence })
        degraded = false
        notice = ''
        return remember(saved)
      }
      const gap = local.presence.accumulatedSeconds - cloud.presence.accumulatedSeconds
      if (gap > 0) {
        Object.assign(cloud.presence, normalizePresence({
          accumulatedSeconds: cloud.presence.accumulatedSeconds + Math.min(gap, MAX_SEGMENT_SECONDS),
          lastMark: 'exit'
        }))
        await session.writePresence(user, cloud.presence)
      }
      degraded = false
      notice = ''
      return remember(cloud)
    } catch (error) {
      if (!denied(error)) notice = LOCAL_NOTICE
      return degrade(localState())
    }
  }

  async function writeCloud(next) {
    const wallet = await writeWallet(next.wallet)
    await session.writePlayerDoc(user, ['tasks', 'state'], next.tasks)
    await session.writePlayerDoc(user, ['profile', 'state'], profileForCloud(next.profile))
    return { ...next, wallet }
  }

  async function writeWallet(wallet) {
    const saved = await session.updateRewardState(user, current => ({
      ok: true, wallet: keepHintBalance(wallet, normalizeWallet(current))
    }))
    for (const claim of wallet.claims) await session.createGradeClaim(user, claim)
    return saved.wallet
  }

  async function savePart(part, value) {
    const wallet = part === 'wallet'
      ? keepHintBalance(normalizeWallet(value), preview ? localState().wallet : state.wallet)
      : state.wallet
    const next = {
      ...state,
      wallet,
      tasks: part === 'tasks' ? normalizeTasks(value) : state.tasks,
      profile: part === 'profile' ? normalizeProfile(value) : state.profile
    }
    remember(next)
    if (preview || degraded || !session || !user) return state
    try {
      if (part === 'wallet') {
        const saved = await writeWallet(next.wallet)
        return remember({ ...state, wallet: saved })
      } else {
        const data = part === 'profile' ? profileForCloud(next.profile) : next.tasks
        await session.writePlayerDoc(user, [part, 'state'], data)
      }
    } catch (error) {
      if (denied(error)) degrade(state)
      else {
        degraded = true
        notice = LOCAL_NOTICE
      }
    }
    return state
  }

  async function changeHint(useNow, hintPoints) {
    const act = wallet => useNow ? useAdvancedHint(wallet, hintPoints) : redeemReward(wallet, 'pista', { hintPoints })
    try {
      const result = preview
        ? act(localState().wallet)
        : await session.updateRewardState(user, saved => act({ ...saved, claims: state.wallet.claims }))
      remember({ ...state, wallet: result.wallet })
      return result
    } catch (error) {
      if (denied(error)) notice = LOCAL_NOTICE
      return { ok: false, error: 'guardado-pista', wallet: state.wallet }
    }
  }

  return {
    get degraded() { return degraded },
    get notice() { return notice },
    get uid() { return uid },
    load,
    saveWallet: value => savePart('wallet', value),
    saveTasks: value => savePart('tasks', value),
    saveProfile: value => savePart('profile', value),
    buyHint: hintPoints => changeHint(false, hintPoints),
    useHint: hintPoints => changeHint(true, hintPoints),
    async loadDisplayName() {
      if (preview) return normalizeDisplayName(readLocal(key + ':name'))
      return normalizeDisplayName(await session.readDisplayName(user))
    },
    async saveDisplayName(displayName) {
      const normalized = normalizeDisplayName(displayName)
      if (preview) writeLocal(key + ':name', normalized)
      else await session.writeDisplayName(user, normalized)
      return normalized
    },
    async publishRank(entry) {
      if (preview || !session || !user) return
      try {
        await session.writeLeaderboard(user, toPublicEntry(entry, uid))
      } catch (error) {
        if (denied(error)) {
          degraded = true
          notice = LOCAL_NOTICE
        }
      }
    },
    async loadRank() {
      if (preview || !session) return []
      try {
        const rows = await session.readLeaderboard()
        return rows.map(row => {
          const entry = { ...toPublicEntry(row.data, row.id), displayName: normalizeDisplayName(row.data.displayName) }
          if (row.id === uid) entry.yours = true
          return entry
        })
      } catch (error) {
        if (denied(error)) {
          degraded = true
          notice = LOCAL_NOTICE
        }
        return []
      }
    }
  }
}

function topicPreviewKey(topic) {
  return STORAGE_PREFIX + ':game:' + topic.id
}

function previewTopicProgress(topic) {
  return normalizeProgress(readLocal(topicPreviewKey(topic)), topic.challenges, topic.scores)
}

export async function loadTopicProgress(ctx, topic) {
  if (ctx.preview) return previewTopicProgress(topic)
  const levels = await ctx.session.loadProgress(ctx.user, topic.id)
  return normalizeProgress(levels, topic.challenges, topic.scores)
}

export async function saveTopicScore(ctx, topic, key, stars) {
  if (!topic.scores.includes(stars)) throw new RangeError('Puntuación fuera de la escala del tema')
  if (!ctx.preview) {
    const levels = await ctx.session.saveBestLevel(ctx.user, topic.id, key, stars)
    return normalizeProgress(levels, topic.challenges, topic.scores)
  }
  const stored = previewTopicProgress(topic)
  const completed = Object.keys(stored).length
  if (!Object.hasOwn(stored, key) && (completed >= topic.challenges || key !== 'l' + (completed + 1))) return stored
  if ((stored[key] ?? 0) >= stars) return stored
  const levels = { ...stored, [key]: stars }
  localStorage.setItem(topicPreviewKey(topic), JSON.stringify(levels))
  return levels
}

export async function saveExtraCompletion(ctx, topic, key) {
  return saveTopicScore(ctx, topic, key, 1)
}

async function loadTopicDocuments(ctx, topics) {
  const entries = await Promise.all(topics.map(async topic => {
    if (topic.id === 'circuito') {
      return [topic.id, ctx.preview ? LOCAL_PANEL_PROGRESS.circuito : await ctx.session.loadGame(ctx.user, topic.id)]
    }
    try {
      const saved = ctx.preview
        ? { levels: previewTopicProgress(topic) }
        : await ctx.session.loadGame(ctx.user, topic.id)
      return [topic.id, saved]
    } catch (error) {
      // Durante el despliegue, las reglas anteriores aún pueden denegar el nuevo documento.
      if (!denied(error)) throw error
      return [topic.id, {}]
    }
  }))
  return Object.fromEntries(entries)
}

export async function loadOtherGamesStanding(ctx) {
  const topics = TOPICS.filter(topic => topic.id !== 'circuito')
  return aggregateTopics(topics, await loadTopicDocuments(ctx, topics))
}

export async function loadSummary(ctx) {
  const documents = await loadTopicDocuments(ctx, TOPICS)
  const summary = aggregateTopics(TOPICS, documents)
  summary.topicLevels = Object.fromEntries(TOPICS.map(topic => [
    topic.id, normalizeProgress(documents[topic.id]?.levels, topic.challenges, topic.scores)
  ]))
  summary.levels = summary.topicLevels.circuito
  return summary
}

export function composeAccount(summary, tasks, wallet, profile) {
  const bonus = taskBonus(tasks)
  const view = accountStanding({
    gameXp: summary.xp,
    gameStars: summary.stars,
    taskXp: bonus.xp,
    taskStars: bonus.stars,
    spentPoints: wallet.spentPoints,
    spentStars: profile.spentStars,
    hintPoints: summary.hintPoints,
    spentHintPoints: wallet.spentHintPoints
  })
  return { summary, bonus, view, wallet, profile, tasks }
}

export async function publishStanding(ctx, model) {
  await ctx.account.publishRank({
    avatar: model.profile.avatar,
    frame: model.profile.frame,
    background: model.profile.background,
    title: model.wallet.equippedTitle,
    level: model.view.level.level,
    stars: model.view.stars
  })
}
