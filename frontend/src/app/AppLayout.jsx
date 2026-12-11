import { Activity, ChartPie, Compass, LogOut } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { Avatar, Button, SkipLink, Wordmark } from '../components'
import { useAuth } from '../auth'
import styles from './AppLayout.module.css'

const MAIN_ID = 'contenido'

/* Secciones de la navegación principal, con los nombres del Figma */
const SECTIONS = [
  { to: '/mercado', label: 'Explorar', Icon: Compass },
  { to: '/cartera', label: 'Mi cartera', Icon: ChartPie },
  { to: '/actividad', label: 'Actividad', Icon: Activity },
]

/*
 * Marco de las pantallas con sesión: cabecera con la marca, la navegación principal y la cuenta, y debajo la
 * pantalla de la ruta. Al cambiar de pantalla la página vuelve arriba y el foco pasa al contenido principal,
 * para que el lector de pantalla empiece por él y no se quede en el enlace pulsado
 */
export default function AppLayout() {
  const { user, logout } = useAuth()
  const [leaving, setLeaving] = useState(false)
  const { pathname } = useLocation()
  const mainRef = useRef(null)
  const previousPath = useRef(pathname)

  useEffect(() => {
    if (previousPath.current === pathname) return
    previousPath.current = pathname
    window.scrollTo(0, 0)
    mainRef.current?.focus({ preventScroll: true })
  }, [pathname])

  const handleLogout = () => {
    setLeaving(true)
    logout()
  }

  return (
    <>
      <SkipLink targetId={MAIN_ID} />
      <header className={styles.header}>
        <Link to="/mercado" className={styles.home} aria-label="inbest, ir a Explorar">
          <Wordmark />
        </Link>

        <nav aria-label="Principal" className={styles.nav}>
          <ul className={styles.sections}>
            {SECTIONS.map(({ to, label, Icon }) => (
              <li key={to}>
                <NavLink to={to} className={styles.section}>
                  <Icon aria-hidden="true" />
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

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

      <main id={MAIN_ID} ref={mainRef} tabIndex={-1} className={styles.main}>
        <Outlet />
      </main>
    </>
  )
}
