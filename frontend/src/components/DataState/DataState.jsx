import { RotateCw } from 'lucide-react'
import Button from '../Button'
import Spinner from '../Spinner'
import styles from './DataState.module.css'

/*
 * Pinta con children(data) lo que devuelve useApiData en cuanto llega. Mientras tanto, un spinner;
 * si la primera carga falla, el error y un botón para reintentar. Si falla un refresco posterior,
 * se siguen viendo los últimos datos. Con isEmpty(data) se muestra emptyText en su lugar.
 */
export default function DataState({ query, loadingLabel, errorText, isEmpty, emptyText, children }) {
  if (query.data !== undefined) {
    if (isEmpty?.(query.data)) {
      return <p className={styles.message}>{emptyText}</p>
    }
    return children(query.data)
  }

  if (query.error) {
    return (
      <div className={styles.message} role="alert">
        <p>{errorText}</p>
        <Button variant="secondary" size="sm" onPress={query.retry}>
          <RotateCw aria-hidden="true" />
          Reintentar
        </Button>
      </div>
    )
  }

  return (
    <div className={styles.loading}>
      <Spinner label={loadingLabel} />
    </div>
  )
}
