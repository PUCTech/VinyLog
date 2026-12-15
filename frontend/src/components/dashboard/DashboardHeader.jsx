import { NavLink } from 'react-router-dom'
import logo from "../../assets/images/logo.png";
import './DashboardHeader.css'
import AvatarMenu from './AvatarMenu'

function DashboardHeader({ search, onSearchChange }) {
  return (
    <header className="dashboard-header">
      <img src={logo} alt="VinyLog" className="dashboard-header__logo" />

      <nav className="library-nav" aria-label="Área do usuário">
        <NavLink to="/explorar">Explorar</NavLink>
        <NavLink to="/dashboard">Minha coleção</NavLink>
        <NavLink to="/lista-de-desejos">Lista de desejos</NavLink>
      </nav>

      <div className="dashboard-header__actions">
        {onSearchChange && (
          <input
            type="search"
            className="dashboard-header__search"
            aria-label="Buscar no seu acervo"
            placeholder="Buscar no seu acervo..."
            value={search}
            onChange={e => onSearchChange(e.target.value)}
          />
        )}
        <AvatarMenu />
      </div>
    </header>
  )
}


export default DashboardHeader