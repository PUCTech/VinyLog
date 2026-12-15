import logo from "../../assets/images/logo.png";
import './LandingHeader.css'

function LandingHeader({ onLogin }) {
  return (
    <header className="landing-header">
      <img src={logo} alt="VinyLog" className="landing-logo" />
      <a href="#entrar" onClick={onLogin} className="landing-login-btn">Entrar</a>
    </header>
  )
}

export default LandingHeader