import VinylDisc from './VinylDisc'
import './Hero.css'

function Hero({ onRegister }) {
  return (
    <section className="hero">
      <div className="hero-text">
        <span className="tag">PARA COLECIONADORES</span>
        <h1>Sua coleção de discos e CDs, num só lugar.</h1>
        <p>O VinylLog é o site para catalogar suas mídias físicas, com todos os dados de cada item e suas próprias avaliações e resenhas!</p>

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