import { NavLink } from 'react-router-dom'
import { ArrowUp, Disc3 } from 'lucide-react'
import './DashboardFooter.css'

function DashboardFooter() {
  return (
    <footer className="dashboard-footer">
      <span className="dashboard-footer__brand">
        <Disc3 size={24} aria-hidden="true" />
        © {new Date().getFullYear()} VinyLog
      </span>
      <nav aria-label="Navegação do rodapé">
        <NavLink to="/explorar">Explorar</NavLink>
        <NavLink to="/dashboard">Minha coleção</NavLink>
        <NavLink to="/lista-de-desejos">Lista de desejos</NavLink>
        <NavLink to="/minhas-resenhas">Minhas resenhas</NavLink>
      </nav>
      <a className="dashboard-footer__top" href="#area-usuario">
        Voltar ao topo <ArrowUp size={16} aria-hidden="true" />
      </a>
      <small className="dashboard-footer__notice" lang="en">
        This application uses <a href="https://www.discogs.com/">Discogs’ API</a> but is not affiliated with, sponsored or endorsed by Discogs. ‘Discogs’ is a trademark of Zink Media, LLC.
      </small>
    </footer>
  )
}

export default DashboardFooter
