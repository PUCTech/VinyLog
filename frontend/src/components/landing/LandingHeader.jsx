import logo from "../../assets/images/logo.png";
import './LandingHeader.css'

function LandingHeader() {
  return (
    <header className="landing-header">
      <img src={logo} alt="VinyLog" className="landing-logo" />
      <a href="#entrar" className="landing-login-btn">Entrar</a>
    </header>
  )
}

export default LandingHeader