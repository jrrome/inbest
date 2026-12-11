import { I18nProvider } from 'react-aria-components'
import { BrowserRouter } from 'react-router'
import { AuthProvider } from '../auth'
import { ToastRegion } from '../components/Toast'

const LOCALE = 'es-ES'

export default function AppProviders({ children }) {
  return (
    <BrowserRouter>
      <I18nProvider locale={LOCALE}>
        <AuthProvider>{children}</AuthProvider>
        <ToastRegion />
      </I18nProvider>
    </BrowserRouter>
  )
}
