import { useEffect, useState } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { getSession, getUser, logout } from '../helpers/api'

export default function ProtectedRoutes() {
  const [user, setUser] = useState()
  const [error, setError] = useState('')

  useEffect(() => {
    const session = getSession()
    const controller = new AbortController()
    function expire() {
      controller.abort()
      logout()
      setUser(null)
    }
    if (!session || session.expires <= Date.now()) {
      expire()
      return
    }
    const timer = setTimeout(expire, session.expires - Date.now())
    getUser(session.token, controller.signal)
      .then(profile => {
        if (controller.signal.aborted) return
        if (profile) setUser(profile)
        else expire()
      })
      .catch(err => {
        if (!controller.signal.aborted) setError(err.message)
      })
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [])

  if (user === null) return <Navigate to="/entrar#entrar" replace />
  if (error) return <p role="alert">{error} <a href="">Tentar novamente</a></p>
  if (!user) return <p role="status">Verificando sua sessão…</p>
  return <Outlet context={user} />
}
