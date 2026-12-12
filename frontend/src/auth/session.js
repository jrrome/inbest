import { showToast } from '../components/Toast'
import { clearStoredTokens, keycloak, loadStoredTokens, storeTokens } from './keycloak'

/*
 * Estado de la sesión fuera de React, para que los eventos de keycloak-js
 * (que pueden llegar antes de montar nada) tengan un único sitio donde escribir.
 * status: loading | authenticated | anonymous | error
 */
let snapshot = { status: 'loading', user: null }
const listeners = new Set()
let initPromise = null

function setSnapshot(next) {
  snapshot = next
  listeners.forEach((listener) => listener())
}

export function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getSnapshot() {
  return snapshot
}

function userFromToken(token) {
  const fullName = [token.given_name, token.family_name].filter(Boolean).join(' ')
  return {
    id: token.sub,
    username: token.preferred_username,
    email: token.email,
    name: token.name || fullName || token.preferred_username,
    roles: token.realm_access?.roles ?? [],
  }
}

function setAuthenticated() {
  storeTokens()
  setSnapshot({ status: 'authenticated', user: userFromToken(keycloak.tokenParsed) })
}

keycloak.onAuthSuccess = setAuthenticated
keycloak.onAuthRefreshSuccess = setAuthenticated

/*
 * keycloak-js solo borra los tokens (y lanza este evento) cuando Keycloak rechaza
 * el refresh token: la sesión ha caducado por inactividad o se cerró en otro sitio.
 * No se renueva el token en segundo plano para que la caducidad por inactividad funcione.
 */
keycloak.onAuthLogout = () => {
  clearStoredTokens()
  setSnapshot({ status: 'anonymous', user: null })
  showToast({
    title: 'Tu sesión ha caducado',
    description: 'Vuelve a entrar para seguir donde lo dejaste.',
  })
}

/*
 * Se llama desde un efecto, así que puede ejecutarse dos veces en StrictMode;
 * una instancia de Keycloak solo admite un init.
 */
export function startSession() {
  initPromise ??= keycloak
    .init({ pkceMethod: 'S256', checkLoginIframe: false, ...loadStoredTokens() })
    .then((authenticated) => {
      if (!authenticated) setSnapshot({ status: 'anonymous', user: null })
    })
    .catch((error) => {
      // Keycloak ha devuelto un error en la redirección de vuelta (p. ej. access_denied)
      if (error?.error) {
        setSnapshot({ status: 'anonymous', user: null })
        showToast({
          title: 'No se ha podido iniciar sesión',
          description: 'Inténtalo de nuevo en unos segundos.',
          tone: 'error',
        })
        return
      }
      // Si la sesión había caducado, onAuthLogout ya ha dejado el estado en anonymous
      if (snapshot.status === 'loading') {
        setSnapshot({ status: 'error', user: null })
      }
    })
  return initPromise
}

const redirectUri = () => `${window.location.origin}/`

/* Tras entrar o registrarse se vuelve a la ruta desde la que se pidió, para que un enlace a /actividad lleve allí */
const returnUri = () => `${window.location.origin}${window.location.pathname}`

export function login() {
  return keycloak.login({ locale: 'es', redirectUri: returnUri() })
}

export function register() {
  return keycloak.register({ locale: 'es', redirectUri: returnUri() })
}

/* Consola de cuenta de Keycloak (contraseña, nombre...), con un enlace de vuelta a la pantalla actual */
export function accountUrl() {
  return keycloak.createAccountUrl({ redirectUri: returnUri() })
}

export function logout() {
  clearStoredTokens()
  return keycloak.logout({ redirectUri: redirectUri() })
}
