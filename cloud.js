import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js'
import {
  browserSessionPersistence, getAuth, GoogleAuthProvider, onAuthStateChanged, setPersistence,
  signInWithEmailAndPassword, signInWithPopup, signOut, updatePassword
} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js'
import { doc, getDocFromServer, getFirestore, runTransaction, serverTimestamp } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js'

export async function connect(config) {
  const app = initializeApp(config)
  const auth = getAuth(app)
  const db = getFirestore(app)
  const provider = new GoogleAuthProvider()
  provider.setCustomParameters({ prompt: 'select_account' })
  await setPersistence(auth, browserSessionPersistence)
  const gameDocument = (user, gameId) => doc(db, 'players', user.uid, 'gameProgress', gameId)
  const activationDocument = user => doc(db, 'passwordActivations', user.uid)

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
