import LoadingBar from './LoadingBar'
import { useEffect, useState } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import DashboardFooter from './dashboard/DashboardFooter'
import { api } from '../helpers/api'

export default function ProtectedRoutes() {
  const [user, setUser] = useState()
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    function expire() { setUser(null) }
    window.addEventListener('session-expired', expire)
    api('/auth/me', { signal: controller.signal })
      .then(profile => { if (!controller.signal.aborted) setUser(profile) })
      .catch(err => {
        if (!controller.signal.aborted) setError(err.message)
      })
    return () => {
      window.removeEventListener('session-expired', expire)
      controller.abort()
    }
  }, [])

  if (user === null) return <Navigate to="/entrar#entrar" replace />
  if (error) return <p role="alert">{error} <a href="">Tentar novamente</a></p>
  if (!user) return <LoadingBar label="Verificando sua sessão" />
  return (
    <div className="dashboard-layout" id="area-usuario" tabIndex={-1}>
      <div>
        <Outlet context={user} />
      </div>
      <DashboardFooter />
    </div>
  )
}
