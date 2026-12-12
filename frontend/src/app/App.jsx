import { lazy, Suspense } from 'react'
import { Link, Navigate, Route, Routes, useLocation } from 'react-router'
import { useAuth } from '../auth'
import ActivityPage from '../features/activity/ActivityPage'
import MarketPage from '../features/market/MarketPage'
import PortfolioPage from '../features/portfolio/PortfolioPage'
import WelcomePage from '../features/welcome/WelcomePage'
import AppLayout from './AppLayout'
import MessagePage from './MessagePage'
import { SessionError, SessionLoading } from './SessionScreen'

/* En el build de producción esta rama desaparece junto con todo src/dev */
const ComponentsPage = import.meta.env.DEV ? lazy(() => import('../dev/ComponentsPage.jsx')) : null

/* Rutas de la sesión iniciada, todas dentro de AppLayout */
function AuthenticatedRoutes() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<Navigate to="/mercado" replace />} />
        <Route path="mercado" element={<MarketPage />} />
        <Route path="cartera" element={<PortfolioPage />} />
        <Route path="actividad" element={<ActivityPage />} />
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
