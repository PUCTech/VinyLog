import { useState } from 'react'
import { Link, useNavigate, useOutletContext } from 'react-router-dom'
import { User, MessageSquareText, Heart, LogOut } from 'lucide-react'
import { logout } from '../../helpers/api'
import './AvatarMenu.css'

function AvatarMenu() {
  const user = useOutletContext()
  const [aberto, setAberto] = useState(false)
  const navigate = useNavigate()

  function fechar() {
    setAberto(false)
  }

  const [error, setError] = useState('')
  async function sair() {
    try {
      await logout()
    } catch (err) {
      setError(err.message)
      return
    }
    navigate('/', { replace: true })
  }

  return (
    <div className="avatar-menu">
      <button type="button" className="avatar-menu__button"
        aria-label="Abrir menu do usuário" aria-expanded={aberto}
        onClick={() => setAberto(!aberto)}>
        <User size={20} />
      </button>

      {aberto && (
        <>
          <div className="avatar-menu__backdrop" onClick={fechar} />

          <nav className="avatar-menu__list">
            <div className="avatar-menu__user">
              <strong>{user.name}</strong>
              <span>{user.email}</span>
            </div>

            <div className="avatar-menu__group">
              <button type="button" className="avatar-menu__item" onClick={fechar}>
                <User size={18} /> Visualizar perfil
              </button>
              <Link to="/minhas-resenhas" className="avatar-menu__item" onClick={fechar}>
                <MessageSquareText size={18} /> Minhas resenhas
              </Link>
              <Link to="/lista-de-desejos" className="avatar-menu__item" onClick={fechar}>
                <Heart size={18} /> Lista de desejos
              </Link>
            </div>

            <div className="avatar-menu__group">
              <button type="button" className="avatar-menu__item" onClick={sair}>
                <LogOut size={18} /> Sair
              </button>
              {error && <p role="alert">{error}</p>}
            </div>
          </nav>
        </>
      )}
    </div>
  )
}

export default AvatarMenu