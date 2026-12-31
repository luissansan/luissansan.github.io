import { createAccount } from './account-store.js?v=bloques-escena'
import { installHeaderNav } from './present.js?v=barra-v3'
import { isLocalPreview } from './preview.js?v=barra-v3'

export function openPage({ vista, get, conceal, run }) {
  if (isLocalPreview(vista)) {
    installHeaderNav(get, true)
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
  return import('./gate.js?v=barra-v3').then(({ startSession }) => startSession({
    get,
    conceal,
    onUser() {},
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

function showFailure(get, conceal) {
  conceal()
  const gate = get('gate')
  gate.hidden = false
  gate.innerHTML = '<div class="gate-intro"><span class="gate-mark" aria-hidden="true">↳</span><h2>No se pudo abrir esta sección</h2><p>Revisa la conexión y vuelve a cargar la página.</p></div>'
}
