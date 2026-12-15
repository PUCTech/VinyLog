import { Link } from 'react-router-dom'
import { mockDiscs } from '../data/mockDiscs'
import './Reviews.css'

function Reviews() {
  const resenhas = mockDiscs.filter((disc) => disc.review)

  return (
    <main className="reviews">
      <Link to="/dashboard">← Minha coleção</Link>
      <h1>Minhas resenhas</h1>

      {resenhas.length === 0 ? (
        <p>Você ainda não escreveu nenhuma resenha.</p>
      ) : (
        resenhas.map((disc) => (
          <article key={disc.id} className="reviews__card">
            <h2>{disc.title}</h2>
            <p>{disc.artist} · {disc.format}</p>
            <div className="reviews__stars">
              {'★'.repeat(disc.rating) + '☆'.repeat(5 - disc.rating)}
            </div>
            <p>{disc.review}</p>
          </article>
        ))
      )}
    </main>
  )
}

export default Reviews