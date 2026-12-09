import { lazy, Suspense } from 'react'
import { useAuth } from '../auth'
import HomePage from '../features/home/HomePage'
import WelcomePage from '../features/welcome/WelcomePage'
import { SessionError, SessionLoading } from './SessionScreen'

/* En el build de producción esta rama desaparece junto con todo src/dev */
const ComponentsPage = import.meta.env.DEV ? lazy(() => import('../dev/ComponentsPage.jsx')) : null

export default function App() {
  const { status, retry } = useAuth()

  if (ComponentsPage && window.location.pathname === '/componentes') {
    return (
      <Suspense fallback={null}>
        <ComponentsPage />
      </Suspense>
    )
  }

  switch (status) {
    case 'authenticated':
      return <HomePage />
    case 'anonymous':
      return <WelcomePage />
    case 'error':
      return <SessionError onRetry={retry} />
    default:
      return <SessionLoading />
  }
}
