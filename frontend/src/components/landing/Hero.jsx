import { Link } from 'react-router-dom'
import VinylDisc from './VinylDisc'
import ReviewCard from './ReviewCard'
import './Hero.css'

function Hero() {
  return (
    <section className="hero">
      <div className="hero-text">
        <span className="tag">PARA COLECIONADORES</span>
        <h1>Sua coleção de discos e CDs, num só lugar.</h1>
        <p>O VinylLog é o site para catalogar suas mídias físicas, com todos os dados de cada item e suas próprias avaliações e resenhas!</p>

        <div className="hero-actions">
          <Link to="/cadastro" className="btn-primary">Criar minha conta</Link>
          <a href="#recursos">Saiba mais</a>
        </div>
      </div>

      <div className="hero-visual">
        <VinylDisc />
        <ReviewCard
          title="Clube da Esquina"
          artist="Milton & Lô Borges"
          year={1972}
          stars={5}
          review="Diretamente de março de 1972, chiado charmoso. Uma das maiores obras do MPB.. Obra-prima!"
        />
      </div>
    </section>
  )
}

export default Hero