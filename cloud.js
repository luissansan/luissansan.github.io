import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js'
import {
  browserSessionPersistence, getAuth, GoogleAuthProvider, onAuthStateChanged, setPersistence, signInWithPopup, signOut
} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js'
import { doc, getDocFromServer, getFirestore, runTransaction } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js'

export async function connect(config) {
  const app = initializeApp(config)
  const auth = getAuth(app)
  const db = getFirestore(app)
  const provider = new GoogleAuthProvider()
  provider.setCustomParameters({ prompt: 'select_account' })
  await setPersistence(auth, browserSessionPersistence)
  const gameDocument = (user, gameId) => doc(db, 'players', user.uid, 'gameProgress', gameId)

  return {
    observe: callback => onAuthStateChanged(auth, callback),
    signIn: () => signInWithPopup(auth, provider),
    signOut: () => signOut(auth),
    async checkEnrollment(user) {
      if (!user.emailVerified || !user.email) throw notEnrolled()
      const access = await getDocFromServer(doc(db, 'classMembers', user.email))
      if (access.data()?.enabled !== true) throw notEnrolled()
    },
    async loadProgress(user, gameId) {
      const saved = await getDocFromServer(gameDocument(user, gameId))
      return saved.data()?.levels ?? {}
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
