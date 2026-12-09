import { ArrowRight, Lock } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button, Wordmark } from '../../components'
import { useAuth } from '../../auth'
import WelcomeVisual from './WelcomeVisual'
import styles from './WelcomePage.module.css'

export default function WelcomePage() {
  const { login, register } = useAuth()
  const [redirecting, setRedirecting] = useState(null)

  // Si el usuario vuelve atrás desde Keycloak, el navegador restaura la página con el spinner activo
  useEffect(() => {
    const reset = (event) => event.persisted && setRedirecting(null)
    window.addEventListener('pageshow', reset)
    return () => window.removeEventListener('pageshow', reset)
  }, [])

  const goTo = (action, redirect) => () => {
    setRedirecting(action)
    redirect()
  }

  return (
    <div className={styles.page}>
      <title>inbest · Invierte en activos tokenizados</title>
      <div className={styles.intro}>
        <header>
          <Wordmark />
        </header>

        <main className={styles.main}>
          <p className={styles.eyebrow}>Inversión on-chain</p>
          <h1 className={styles.title}>Invierte en activos tokenizados</h1>
          <p className={styles.lead}>
            Empieza a invertir en minutos, con liquidación on-chain y sin comisiones de custodia.
          </p>
          <div className={styles.actions}>
            <Button
              size="lg"
              onPress={goTo('register', register)}
              isPending={redirecting === 'register'}
              isDisabled={redirecting === 'login'}
              pendingLabel="Abriendo el registro"
            >
              Crear cuenta
              <ArrowRight aria-hidden="true" />
            </Button>
            <Button
              variant="secondary"
              size="lg"
              onPress={goTo('login', login)}
              isPending={redirecting === 'login'}
              isDisabled={redirecting === 'register'}
              pendingLabel="Abriendo el inicio de sesión"
            >
              Entrar
            </Button>
          </div>
        </main>

        <footer className={styles.footer}>
          <Lock aria-hidden="true" />
          Tus datos viajan cifrados
        </footer>
      </div>

      <div className={styles.visual}>
        <WelcomeVisual />
      </div>
    </div>
  )
}
