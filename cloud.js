import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js'
import {
  browserSessionPersistence, getAuth, GoogleAuthProvider, onAuthStateChanged, setPersistence,
  signInWithEmailAndPassword, signInWithPopup, signOut, updatePassword
} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js'
import {
  collection, doc, getDocFromServer, getDocs, getFirestore, runTransaction, serverTimestamp, setDoc
} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js'
import { walletForCloud } from './rewards.js?v=salida-libre'
import { nextSessionPresence, normalizeSessionPresence, normalizeSessionSeconds } from './presence.js?v=ranking-sesion'

export async function connect(config) {
  const app = initializeApp(config)
  const auth = getAuth(app)
  const db = getFirestore(app)
  const provider = new GoogleAuthProvider()
  provider.setCustomParameters({ prompt: 'select_account' })
  await setPersistence(auth, browserSessionPersistence)
  const gameDocument = (user, gameId) => doc(db, 'players', user.uid, 'gameProgress', gameId)
  const activationDocument = user => doc(db, 'passwordActivations', user.uid)
  const displayNameDocument = user => doc(db, 'leaderboardNames', user.uid)
  const presenceDocument = user => doc(db, 'players', user.uid, 'presence', 'state')
  const boardDocument = user => doc(db, 'leaderboard', user.uid)

  return {
    observe: callback => onAuthStateChanged(auth, callback),
    signIn: () => signInWithPopup(auth, provider),
    signInWithPassword: (email, password) => signInWithEmailAndPassword(auth, email, password),
    signOut: () => signOut(auth),
    async checkEnrollment(user) {
      const { signInProvider } = await user.getIdTokenResult()
      const passwordAccount = signInProvider === 'password'
      if (!user.email || (!passwordAccount && !user.emailVerified)) throw notEnrolled()
      try {
        const access = await getDocFromServer(doc(db, 'classMembers', user.email))
        if (access.data()?.enabled !== true) throw notEnrolled()
        return passwordAccount && !(await getDocFromServer(activationDocument(user))).exists()
      } catch (error) {
        if (error.code === 'permission-denied') throw notEnrolled()
        throw error
      }
    },
    async completePasswordSetup(user, password) {
      await updatePassword(user, password)
      const ref = activationDocument(user)
      await runTransaction(db, async transaction => {
        if (!(await transaction.get(ref)).exists()) {
          transaction.set(ref, { completedAt: serverTimestamp() })
        }
      })
    },
    async loadProgress(user, gameId) {
      const saved = await getDocFromServer(gameDocument(user, gameId))
      return saved.data()?.levels ?? {}
    },
    async loadGame(user, gameId) {
      const saved = await getDocFromServer(gameDocument(user, gameId))
      return saved.data() ?? {}
    },
    async readPlayerDoc(user, segments) {
      const saved = await getDocFromServer(doc(db, 'players', user.uid, ...segments))
      return saved.data() ?? null
    },
    async writePlayerDoc(user, segments, data) {
      await setDoc(doc(db, 'players', user.uid, ...segments), data)
    },
    updateRewardState(user, update) {
      const ref = doc(db, 'players', user.uid, 'rewards', 'state')
      return runTransaction(db, async transaction => {
        const snapshot = await transaction.get(ref)
        const outcome = update(snapshot.data() ?? {})
        if (outcome.ok) transaction.set(ref, walletForCloud(outcome.wallet))
        return outcome
      })
    },
    async ensurePlayerDoc(user, segments, data) {
      const ref = doc(db, 'players', user.uid, ...segments)
      const payload = { ...data }
      if (payload.markAt === 'SERVER') payload.markAt = serverTimestamp()
      await runTransaction(db, async transaction => {
        if (!(await transaction.get(ref)).exists()) transaction.set(ref, payload)
      })
    },
    async readGradeClaims(user) {
      const saved = await getDocs(collection(db, 'players', user.uid, 'gradeClaims'))
      return saved.docs.map(item => {
        const data = item.data()
        const redeemedAt = typeof data.redeemedAt?.toDate === 'function'
          ? data.redeemedAt.toDate().toISOString()
          : ''
        return {
          evaluation: data.evaluation,
          cost: data.cost,
          redeemedAt,
          status: data.status
        }
      })
    },
    async createGradeClaim(user, claim) {
      const ref = doc(db, 'players', user.uid, 'gradeClaims', claim.evaluation)
      const existing = await getDocFromServer(ref)
      if (existing.exists()) return
      try {
        await setDoc(ref, {
          evaluation: claim.evaluation,
          cost: claim.cost,
          redeemedAt: serverTimestamp(),
          status: 'pendiente'
        })
      } catch (error) {
        if (error.code !== 'permission-denied') throw error
        const saved = await getDocFromServer(ref).catch(() => null)
        if (!saved?.exists()) throw error
      }
    },
    async writePresence(user, presence) {
      await setDoc(presenceDocument(user), {
        accumulatedSeconds: presence.accumulatedSeconds,
        lastMark: presence.lastMark,
        markAt: serverTimestamp()
      }, { merge: true })
    },
    writeSessionMark(user, mark) {
      return runTransaction(db, async transaction => {
        const ref = presenceDocument(user)
        const previous = await transaction.get(ref)
        const current = normalizeSessionPresence(previous.data())
        const next = nextSessionPresence(previous.data(), mark)
        if (JSON.stringify(next) === JSON.stringify(current)) return

        const board = boardDocument(user)
        const changed = next.sessionSeconds !== current.sessionSeconds
        const ranked = changed && (await transaction.get(board)).exists()
        const initial = previous.exists() ? {} : { accumulatedSeconds: 0, lastMark: 'enter' }
        transaction.set(ref, { ...initial, ...next, markAt: serverTimestamp() }, { merge: true })
        if (ranked) transaction.update(board, { sessionSeconds: next.sessionSeconds })
      })
    },
    async readLeaderboard() {
      const [saved, names] = await Promise.all([
        getDocs(collection(db, 'leaderboard')),
        getDocs(collection(db, 'leaderboardNames'))
      ])
      const displayNames = new Map(names.docs.map(item => [item.id, item.data().displayName]))
      return saved.docs.map(item => ({
        id: item.id,
        data: { ...item.data(), displayName: displayNames.get(item.id) }
      }))
    },
    async readDisplayName(user) {
      const saved = await getDocFromServer(displayNameDocument(user))
      return saved.data()?.displayName ?? ''
    },
    async writeDisplayName(user, displayName) {
      await setDoc(displayNameDocument(user), { displayName })
    },
    async writeLeaderboard(user, data) {
      const { sessionSeconds: _, ...entry } = data
      await runTransaction(db, async transaction => {
        const presence = await transaction.get(presenceDocument(user))
        const sessionSeconds = normalizeSessionSeconds(presence.data()?.sessionSeconds)
        transaction.set(boardDocument(user), sessionSeconds > 0 ? { ...entry, sessionSeconds } : entry)
      })
    },
    async loadCircuitoAccess(user) {
      const { signInProvider, claims } = await user.getIdTokenResult()
      const verifiedGoogle = signInProvider === 'google.com' && claims.email_verified === true
      const [settings, role] = await Promise.all([
        getDocFromServer(doc(db, 'gameSettings', 'circuito')),
        verifiedGoogle ? getDocFromServer(doc(db, 'circuitoPreviewUsers', user.uid)) : undefined
      ])
      return {
        constructionOpen: settings.data()?.constructionOpen === true,
        teacherPreview: role?.data()?.enabled === true
      }
    },
    saveBestLevel(user, gameId, key, stars) {
      const ref = gameDocument(user, gameId)
      return runTransaction(db, async transaction => {
        const snapshot = await transaction.get(ref)
        const former = snapshot.data()?.levels ?? {}
        if ((former[key] ?? 0) >= stars) return former
        const levels = { ...former, [key]: stars }
        transaction.set(ref, { levels })
        return levels
      })
    }
  }
}

function notEnrolled() {
  const error = new Error('Cuenta sin autorización para entrar en el aula.')
  error.code = 'not-enrolled'
  return error
}
