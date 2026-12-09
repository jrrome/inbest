import { RotateCw } from 'lucide-react'
import { Button, Spinner, Wordmark } from '../components'
import styles from './SessionScreen.module.css'

export function SessionLoading() {
  return (
    <main className={styles.screen}>
      <title>inbest</title>
      <output className={styles.loading}>
        <Spinner size="lg" />
        Comprobando tu sesión
      </output>
    </main>
  )
}

export function SessionError({ onRetry }) {
  return (
    <main className={styles.screen}>
      <title>inbest · Sin conexión con el acceso</title>
      <div className={styles.panel}>
        <Wordmark />
        <h1 className={styles.title}>No podemos comprobar tu sesión</h1>
        <p className={styles.text}>
          El servicio de acceso no responde. Revisa tu conexión y vuelve a intentarlo; tu sesión
          sigue guardada en esta pestaña.
        </p>
        <Button onPress={onRetry}>
          <RotateCw aria-hidden="true" />
          Reintentar
        </Button>
      </div>
    </main>
  )
}
