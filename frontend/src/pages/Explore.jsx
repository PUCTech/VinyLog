import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import DashboardHeader from '../components/dashboard/DashboardHeader'
import AddItemModal from '../components/dashboard/AddItemModal'
import MusicAssistant from '../components/explore/MusicAssistant'
import Recommendations from '../components/explore/Recommendations'
import './Explore.css'

const genres = {
  '': 'Todos', Rock: 'Rock', Pop: 'Pop', Jazz: 'Jazz', Electronic: 'Eletrônica',
  Latin: 'Latina', 'Hip Hop': 'Hip hop', 'Funk / Soul': 'Funk / Soul',
  Reggae: 'Reggae', Blues: 'Blues', Classical: 'Clássica',
}

export default function Explore() {
  const [params, setParams] = useSearchParams()
  const genre = params.get('genero') || ''
  const page = Math.max(1, Math.min(100, Number.parseInt(params.get('pagina'), 10) || 1))
  const [modal, setModal] = useState(null)
  const [notice, setNotice] = useState('')

  function change(value, number) {
    setNotice('')
    setParams({ genero: value, pagina: number })
  }

  return (
    <>
      <DashboardHeader />
      <main className="explore">
        <h1>Explorar</h1>
        <MusicAssistant />
        <p>Descubra discos populares entre colecionadores.</p>
        <div className="explore-genres" role="group" aria-label="Gênero musical">
          {Object.entries(genres).map(([value, label]) => (
            <button key={value} aria-pressed={genre === value}
              onClick={() => change(value, 1)}>{label}</button>
          ))}
        </div>
        {notice && <p role="status">{notice}</p>}
        <Recommendations key={genre + ':' + page} genre={genre} page={page}
          onSelect={setModal} onPage={number => change(genre, number)} />
      </main>
      {modal && <AddItemModal initialRelease={modal.release} wishlist={modal.wishlist}
        onClose={() => setModal(null)}
        onAdd={() => setNotice(modal.wishlist ? 'Disco adicionado à lista de desejos.' : 'Disco adicionado à coleção.')} />}
    </>
  )
}
