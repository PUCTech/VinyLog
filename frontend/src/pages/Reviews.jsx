import LoadingBar from '../components/LoadingBar'
import DashboardHeader from '../components/dashboard/DashboardHeader'
import { Link } from 'react-router-dom'
import useLibrary from '../helpers/useLibrary'
import './Reviews.css'

function Reviews() {
  const { items, error, loading } = useLibrary('/dashboard')
  const resenhas = [...new Map(items.filter(d => d.review).map(d => [d.album_id, d])).values()]

  return (
    <>
      <DashboardHeader />
      <main className="reviews">
        <Link to="/dashboard">← Minha coleção</Link>
        <h1>Minhas resenhas</h1>

        {loading ? <LoadingBar label="Carregando resenhas" /> : error ? <p role="alert">{error}</p> : resenhas.length === 0 ? (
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
    </>
  )
}

export default Reviews