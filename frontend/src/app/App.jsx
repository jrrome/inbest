import { lazy, Suspense } from 'react'
import { Link, Navigate, Route, Routes, useLocation } from 'react-router'
import { useAuth } from '../auth'
import MarketPage from '../features/market/MarketPage'
import WelcomePage from '../features/welcome/WelcomePage'
import AppLayout from './AppLayout'
import MessagePage from './MessagePage'
import { SessionError, SessionLoading } from './SessionScreen'

/* En el build de producción esta rama desaparece junto con todo src/dev */
const ComponentsPage = import.meta.env.DEV ? lazy(() => import('../dev/ComponentsPage.jsx')) : null

/*
 * Rutas de la sesión iniciada, todas dentro de AppLayout. Mi cartera y Actividad muestran un aviso
 * hasta que estén hechas: basta con cambiar su element por la pantalla
 */
function AuthenticatedRoutes() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<Navigate to="/mercado" replace />} />
        <Route path="mercado" element={<MarketPage />} />
        <Route
          path="cartera"
          element={
            <MessagePage title="Mi cartera">
              <p>Aquí verás tus posiciones, tu efectivo y tu wallet.</p>
              <p>Esta pantalla todavía está en construcción.</p>
            </MessagePage>
          }
        />
        <Route
          path="actividad"
          element={
            <MessagePage title="Actividad">
              <p>Aquí verás tus órdenes, tus trades con su liquidación y los movimientos de tu efectivo.</p>
              <p>Esta pantalla todavía está en construcción.</p>
            </MessagePage>
          }
        />
        <Route
          path="*"
          element={
            <MessagePage title="No encontramos esta página">
              <p>La dirección no existe o ha cambiado.</p>
              <p>
                <Link to="/mercado">Volver a Explorar</Link>
              </p>
            </MessagePage>
          }
        />
      </Route>
    </Routes>
  )
}

export default function App() {
  const { status, retry } = useAuth()
  const { pathname } = useLocation()

  if (ComponentsPage && pathname === '/componentes') {
    return (
      <Suspense fallback={null}>
        <ComponentsPage />
      </Suspense>
    )
  }

  switch (status) {
    case 'authenticated':
      return <AuthenticatedRoutes />
    case 'anonymous':
      return <WelcomePage />
    case 'error':
      return <SessionError onRetry={retry} />
    default:
      return <SessionLoading />
  }
}
