import { UNSTABLE_ToastQueue as ToastQueue } from 'react-aria-components'

export const toastQueue = new ToastQueue({ maxVisibleToasts: 3 })

const DEFAULT_TIMEOUT = 6000

/*
 * tone: success | info | error.
 * Los errores no desaparecen solos: el usuario tiene que poder leerlos sin prisa
 * y cerrarlos cuando quiera. El resto se cierra a los 6 s (React Aria exige al menos 5 s).
 */
export function showToast({ title, description, tone = 'info', timeout }) {
  const effectiveTimeout = tone === 'error' ? undefined : (timeout ?? DEFAULT_TIMEOUT)
  return toastQueue.add({ title, description, tone }, { timeout: effectiveTimeout })
}
