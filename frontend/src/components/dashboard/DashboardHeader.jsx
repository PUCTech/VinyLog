import { NavLink } from 'react-router-dom'
import logo from "../../assets/images/logo.png";
import './DashboardHeader.css'
import AvatarMenu from './AvatarMenu'

function DashboardHeader({ onAddClick, search, onSearchChange }) {
  return (
    <header className="dashboard-header">
      <img src={logo} alt="VinyLog" className="dashboard-header__logo" />

      <nav className="library-nav" aria-label="Área do usuário">
        <NavLink to="/explorar">Explorar</NavLink>
        <NavLink to="/dashboard">Minha coleção</NavLink>
      </nav>

      {onSearchChange && <input
        type="search"
        className="dashboard-header__search"
        placeholder="Buscar no seu acervo..."
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
      />}

      <button type="button" className="dashboard-header__add" onClick={onAddClick}>
        + Adicionar Disco
      </button>

      <AvatarMenu />
    </header>
  )
}


export default DashboardHeader