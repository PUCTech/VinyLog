import VinylDisc from './VinylDisc'
import './Hero.css'

function Hero({ onRegister }) {
  return (
    <section className="hero">
      <div className="hero-text">
        <span className="tag">PARA COLECIONADORES</span>
        <h1>Sua coleção de discos e CDs em um só lugar<span>.</span></h1>
        <p>Catalogue seus discos, descubra novas prensagens e registre a história de cada álbum na sua estante.</p>

        <div className="hero-actions">
          <a href="#entrar" onClick={onRegister} className="btn-primary">Criar minha conta</a>
          <a href="#recursos">Saiba mais</a>
        </div>
      </div>

      <div className="hero-visual">
        <VinylDisc />
      </div>
    </section>
  )
}

export default Hero