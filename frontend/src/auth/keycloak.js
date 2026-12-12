import Keycloak from 'keycloak-js'

const STORAGE_KEY = 'inbest.auth'

/* Margen con el que se renueva el access token antes de que caduque, en segundos */
const MIN_VALIDITY = 30

function requireEnv(name) {
  const value = import.meta.env[name]
  if (!value) {
    throw new Error(`Falta la variable de entorno ${name}`)
  }
  return value
}

export const keycloak = new Keycloak({
  url: requireEnv('VITE_KEYCLOAK_URL'),
  realm: requireEnv('VITE_KEYCLOAK_REALM'),
  clientId: requireEnv('VITE_KEYCLOAK_CLIENT_ID'),
})

/*
 * Los tokens se guardan en sessionStorage: sobreviven a una recarga,
 * se borran al cerrar la pestaña y no se comparten entre pestañas.
 */
export function loadStoredTokens() {
  try {
    const stored = JSON.parse(sessionStorage.getItem(STORAGE_KEY))
    return stored?.token && stored?.refreshToken ? stored : null
  } catch {
    return null
  }
}

export function storeTokens() {
  const { token, refreshToken, idToken } = keycloak
  if (token && refreshToken) {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ token, refreshToken, idToken }))
  }
}

export function clearStoredTokens() {
  sessionStorage.removeItem(STORAGE_KEY)
}

export function hasSession() {
  return Boolean(keycloak.authenticated)
}

/*
 * Devuelve un access token válido durante al menos MIN_VALIDITY segundos,
 * renovándolo si hace falta. Con force=true lo renueva siempre (tras un 401).
 * Lanza un error si no hay sesión o si la renovación falla.
 */
export async function getAccessToken({ force = false } = {}) {
  if (!hasSession()) {
    throw new Error('No hay sesión iniciada')
  }
  await keycloak.updateToken(force ? -1 : MIN_VALIDITY)
  return keycloak.token
}
