import { createAccount } from './account-store.js?v=perfil-nombre'
import { flushPresence } from './presence-client.js'
import { installSessionMenu } from './present.js?v=perfil-nombre'
import { isLocalPreview, SESSION_DETAIL, SESSION_LABEL } from './preview.js'

export function openPage({ vista, get, conceal, run }) {
  if (isLocalPreview(vista)) {
    wirePreview(get)
    const account = createAccount({ preview: true })
    return account.load().then(stored => run({
      preview: true,
      account,
      stored,
      user: null,
      session: null
    })).catch(error => {
      console.error(error)
      showFailure(get, conceal)
    })
  }
  return import('./gate.js?v=perfil-nombre').then(({ startSession }) => startSession({
    get,
    conceal,
    onUser() {},
    async onLogout() {
      await Promise.race([
        flushPresence(),
        new Promise(resolve => setTimeout(resolve, 1200))
      ])
    },
    async onAuthorized(user, session, isCurrent) {
      try {
        const account = createAccount({ preview: false, session, user })
        const stored = await account.load()
        if (!isCurrent()) return
        await run({ preview: false, account, stored, user, session, isCurrent })
      } catch (error) {
        if (!isCurrent()) return
        console.error(error)
        showFailure(get, conceal)
      }
    }
  }))
}

function wirePreview(get) {
  get('profile').hidden = false
  get('profile').textContent = SESSION_LABEL
  get('profile-detail').textContent = SESSION_DETAIL
  installSessionMenu(get, true)
  get('logout').onclick = async () => {
    await flushPresence()
    location.href = '/'
  }
}

function showFailure(get, conceal) {
  conceal()
  const gate = get('gate')
  gate.hidden = false
  gate.innerHTML = '<div class="gate-intro"><span class="gate-mark" aria-hidden="true">↳</span><h2>No se pudo abrir esta sección</h2><p>Revisa la conexión y vuelve a cargar la página.</p></div>'
}
