import { connect } from './cloud.js?v=ranking-sesion'
import { firebaseConfig } from './firebase-config.js'
import { el, installSessionMenu } from './present.js?v=barra-v2'
import { trackSession } from './presence-client.js?v=ranking-sesion'
import { SESSION_DETAIL, SESSION_LABEL } from './preview.js'

export function startSession({ get, conceal, onUser, onAuthorized }) {
  let session
  let account = null
  let authVersion = 0
  let signingOut = false
  let tracking

  function waitForPresence(work) {
    return Promise.race([work, new Promise(resolve => setTimeout(resolve, 1200))])
  }

  async function authorize(user, version, openedAt) {
    tracking = trackSession(session, user, openedAt)
    await waitForPresence(tracking.ready)
    if (version === authVersion) await onAuthorized(user, session, () => version === authVersion)
  }

  function showGate(title, copy, options = '') {
    conceal()
    get('profile').hidden = !account
    const gate = get('gate')
    gate.hidden = false
    gate.innerHTML = '<div class="gate-intro"><span class="gate-mark" aria-hidden="true">↳</span><h2>' +
      title + '</h2><p>' + copy + '</p></div>' + (options ? '<div class="gate-actions">' + options + '</div>' : '')
  }

  function loginGate(message = '') {
    if (!session) {
      showGate('Inicia sesión para jugar', message, '<button type="button" class="btn filled button primary" id="login">Reintentar conexión</button>')
      get('login').onclick = () => {
        get('login').disabled = true
        return initializeAuth()
      }
      return
    }
    showGate('Inicia sesión para jugar', 'Usa tu correo del centro y tu contraseña. Si es tu primer acceso, el juego te pedirá que elijas una nueva.',
      '<form class="auth-form" id="password-login"><div class="input-field">' +
      '<input id="school-email" name="email" type="email" autocomplete="username" placeholder="usuario@g.educaand.es" required>' +
      '<label for="school-email">Correo del centro</label></div><div class="input-field">' +
      '<input id="school-password" name="password" type="password" autocomplete="current-password" placeholder=" " required>' +
      '<label for="school-password">Contraseña</label></div>' +
      '<div class="controls"><button class="btn filled button primary" type="submit">Entrar <span aria-hidden="true">→</span></button>' +
      '<button type="button" class="btn outlined button secondary" id="login">Entrar con Google</button></div></form>' +
      '<p class="feedback" id="login-status" role="status"></p>')
    const form = get('password-login')
    const status = get('login-status')
    status.textContent = message
    async function signIn(action, pending, failure) {
      const buttons = [...form.querySelectorAll('button')]
      buttons.forEach(button => { button.disabled = true })
      status.textContent = pending
      try {
        await action()
      } catch (error) {
        buttons.forEach(button => { button.disabled = false })
        status.textContent = failure(error)
      }
    }
    form.onsubmit = event => {
      event.preventDefault()
      const email = get('school-email').value.trim().toLowerCase()
      if (!/^[^\s@]+@g\.educaand\.es$/.test(email)) {
        status.textContent = 'Introduce tu correo terminado en @g.educaand.es.'
        get('school-email').focus()
        return
      }
      return signIn(() => session.signInWithPassword(email, get('school-password').value), 'Comprobando el acceso…',
        error => error.code === 'auth/too-many-requests'
          ? 'Demasiados intentos. Espera un poco y vuelve a probar.'
          : 'No se pudo entrar. Comprueba el correo y la contraseña.')
    }
    get('login').onclick = () => signIn(() => session.signIn(), 'Abriendo Google…',
      error => error.code === 'auth/popup-closed-by-user'
        ? 'Se cerró la ventana de Google. Puedes volver a intentarlo.'
        : 'No se pudo iniciar sesión. Revisa la conexión y permite las ventanas emergentes.')
  }

  function showAccessError(error) {
    const unauthorized = error.code === 'not-enrolled'
    showGate(unauthorized ? 'Cuenta sin acceso al aula' : 'No se pudo recuperar el progreso',
      unauthorized ? 'Cierra la sesión y entra con la cuenta autorizada por tu profesor.'
        : 'Revisa la conexión e inténtalo volviendo a iniciar sesión.',
      '<button class="btn outlined button secondary" type="button" id="gate-logout">Cerrar sesión</button>')
    get('gate-logout').onclick = logout
  }

  function passwordSetupGate(user, version, openedAt) {
    showGate('Elige tu nueva contraseña', 'Usa al menos ocho caracteres. La necesitarás la próxima vez que entres.',
      '<form class="auth-form" id="password-setup"><div class="input-field">' +
      '<input id="new-password" type="password" autocomplete="new-password" placeholder=" " minlength="8" required>' +
      '<label for="new-password">Nueva contraseña</label></div><div class="input-field">' +
      '<input id="repeat-password" type="password" autocomplete="new-password" placeholder=" " minlength="8" required>' +
      '<label for="repeat-password">Repite la contraseña</label></div>' +
      '<div class="controls"><button type="submit" class="btn filled button primary">Cambiar contraseña y jugar</button>' +
      '<button type="button" class="btn outlined button secondary" id="gate-logout">Cerrar sesión</button></div></form>' +
      '<p class="feedback" id="password-status" role="status"></p>')
    const form = get('password-setup')
    const status = get('password-status')
    get('gate-logout').onclick = logout
    form.onsubmit = async event => {
      event.preventDefault()
      const password = get('new-password').value
      if (password !== get('repeat-password').value) {
        status.textContent = 'Las contraseñas no coinciden.'
        get('repeat-password').focus()
        return
      }
      const button = form.querySelector('button[type="submit"]')
      button.disabled = true
      status.textContent = 'Guardando la nueva contraseña…'
      try {
        await session.completePasswordSetup(user, password)
        if (version !== authVersion) return
        await authorize(user, version, openedAt)
      } catch (error) {
        if (version !== authVersion) return
        button.disabled = false
        if (error.code === 'auth/requires-recent-login') {
          status.textContent = 'Cierra sesión y vuelve a entrar para cambiar la contraseña.'
          return
        }
        if (error.code === 'not-enrolled') {
          showAccessError(error)
          return
        }
        status.textContent = 'No se pudo completar el cambio. Inténtalo otra vez.'
      }
    }
    get('new-password').focus()
  }

  async function initializeAuth() {
    try {
      session = await connect(firebaseConfig)
      session.observe(async user => {
        const version = ++authVersion
        const openedAt = Date.now()
        if (tracking) {
          if (!user || account?.uid !== user.uid) tracking.close()
          else tracking.dispose()
          tracking = undefined
        }
        account = user
        onUser(user, version)
        get('profile').textContent = SESSION_LABEL
        profileDetail.textContent = user ? SESSION_DETAIL : ''
        retryLogout.hidden = true
        if (!user) {
          loginGate()
          return
        }
        showGate('Comprobando el acceso', 'Estamos recuperando tu progreso.')
        try {
          const needsPassword = await session.checkEnrollment(user)
          if (version !== authVersion) return
          if (needsPassword) return passwordSetupGate(user, version, openedAt)
          await authorize(user, version, openedAt)
        } catch (error) {
          if (version !== authVersion) return
          showAccessError(error)
        }
      })
    } catch {
      session = undefined
      loginGate('No se pudo conectar con el servicio de acceso.')
    }
  }

  async function logout() {
    if (signingOut) return
    signingOut = true
    retryLogout.hidden = true
    dialog.close()
    const user = account
    try {
      if (tracking) await waitForPresence(tracking.close())
      await session.signOut()
    } catch {
      if (user && user === account && tracking) tracking = trackSession(session, user)
      profileDetail.textContent = 'La sesión sigue abierta. Intenta cerrarla de nuevo.'
      retryLogout.hidden = false
      dialog.showModal()
      retryLogout.focus()
    } finally {
      signingOut = false
    }
  }

  installSessionMenu(get)
  const dialog = get('profile-dialog')
  const profileDetail = get('profile-detail')
  const retryLogout = el('button', 'btn outlined button secondary', 'Cerrar sesión')
  retryLogout.type = 'button'
  retryLogout.hidden = true
  retryLogout.onclick = logout
  profileDetail.after(retryLogout)
  get('logout').onclick = logout
  return initializeAuth()
}
