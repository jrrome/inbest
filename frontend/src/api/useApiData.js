import { useCallback, useEffect, useState } from 'react'
import { apiFetch } from './client'

/*
 * Pide path a la API al montar y cada vez que cambian path o revision (súbela para forzar una recarga).
 * Con refreshMs lo vuelve a pedir cada refreshMs mientras la pestaña está visible: el backend no avisa
 * de los cambios. Los datos se conservan durante los refrescos, así que la pantalla no parpadea.
 * Con path null no pide nada.
 * Devuelve { data, error, isLoading, retry }; data es undefined hasta que llega la primera respuesta.
 */
export function useApiData(path, { refreshMs, revision } = {}) {
  const [state, setState] = useState({ path: null, data: undefined, error: null })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!path) return undefined
    const controller = new AbortController()

    const load = () =>
      apiFetch(path, { signal: controller.signal })
        .then((data) => setState({ path, data, error: null }))
        .catch((error) => {
          if (!controller.signal.aborted) {
            setState((current) => ({ ...current, path, error }))
          }
        })

    load()
    const timer = refreshMs ? setInterval(() => !document.hidden && load(), refreshMs) : undefined
    return () => {
      controller.abort()
      clearInterval(timer)
    }
  }, [path, refreshMs, revision, attempt])

  const retry = useCallback(() => {
    setState((current) => ({ ...current, error: null }))
    setAttempt((n) => n + 1)
  }, [])

  // Lo que llegó para otra ruta no vale: hasta que llega lo nuevo, se está cargando
  const isCurrent = state.path === path
  const data = isCurrent ? state.data : undefined
  const error = isCurrent ? state.error : null
  return { data, error, isLoading: Boolean(path) && data === undefined && !error, retry }
}
