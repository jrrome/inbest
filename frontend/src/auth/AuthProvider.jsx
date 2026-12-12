import { useEffect, useMemo, useSyncExternalStore } from 'react'
import { AuthContext } from './AuthContext'
import { accountUrl, getSnapshot, login, logout, register, startSession, subscribe } from './session'

const retry = () => window.location.reload()

export default function AuthProvider({ children }) {
  const { status, user } = useSyncExternalStore(subscribe, getSnapshot)

  useEffect(() => {
    startSession()
  }, [])

  const value = useMemo(
    () => ({ status, user, login, register, logout, accountUrl, retry }),
    [status, user],
  )

  return <AuthContext value={value}>{children}</AuthContext>
}
