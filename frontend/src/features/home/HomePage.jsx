import { LogOut } from 'lucide-react'
import { useState } from 'react'
import { Avatar, Button, SkipLink, Wordmark } from '../../components'
import { useAuth } from '../../auth'
import MarketPage from '../market/MarketPage'
import styles from './HomePage.module.css'

const MAIN_ID = 'contenido'

export default function HomePage() {
  const { user, logout } = useAuth()
  const [leaving, setLeaving] = useState(false)

  const handleLogout = () => {
    setLeaving(true)
    logout()
  }

  return (
    <>
      <SkipLink targetId={MAIN_ID} />
      <header className={styles.header}>
        <Wordmark />
        <div className={styles.account}>
          <Avatar name={user.name} />
          <div className={styles.identity}>
            <span className={styles.name}>{user.name}</span>
            {user.email && <span className={styles.email}>{user.email}</span>}
          </div>
          <Button
            variant="secondary"
            size="sm"
            onPress={handleLogout}
            isPending={leaving}
            pendingLabel="Cerrando sesión"
          >
            <LogOut aria-hidden="true" />
            Cerrar sesión
          </Button>
        </div>
      </header>

      <main id={MAIN_ID} tabIndex={-1} className={styles.main}>
        <MarketPage />
      </main>
    </>
  )
}
