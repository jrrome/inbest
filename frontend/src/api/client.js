import { getAccessToken, hasSession } from '../auth'

/* Error de la API con los campos de ProblemDetail; code solo viene en los 409 */
export class ApiError extends Error {
  constructor(status, problem = {}) {
    super(problem.detail || problem.title || `Error ${status}`)
    this.name = 'ApiError'
    this.status = status
    this.title = problem.title
    this.detail = problem.detail
    this.code = problem.code
  }
}

/* Sin sesión la petición va sin token: solo sirve para las rutas públicas (los GET del mercado) */
async function send(path, { body, headers, ...options }, forceRefresh) {
  const token = hasSession() ? await getAccessToken({ force: forceRefresh }) : null
  return fetch(path, {
    ...options,
    headers: {
      Accept: 'application/json',
      ...(body !== undefined && { 'Content-Type': 'application/json' }),
      ...headers,
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}

async function readProblem(response) {
  try {
    return await response.json()
  } catch {
    return {}
  }
}

/*
 * Llama a /api con el access token, si hay sesión. Si el backend responde 401 (token revocado
 * o desfasado), renueva el token una vez y repite la petición.
 * body se envía como JSON; la respuesta se devuelve ya parseada (null si no hay cuerpo).
 */
export async function apiFetch(path, options = {}) {
  let response = await send(path, options, false)
  if (response.status === 401 && hasSession()) {
    response = await send(path, options, true)
  }

  if (!response.ok) {
    throw new ApiError(response.status, await readProblem(response))
  }

  if (response.status === 204) return null
  const text = await response.text()
  return text ? JSON.parse(text) : null
}
