import LoadingBar from '../components/LoadingBar'
import { useCallback, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import DashboardHeader from '../components/dashboard/DashboardHeader'
import AddItemModal from '../components/dashboard/AddItemModal'
import VinylDisc from '../components/landing/VinylDisc'
import MusicAssistant from '../components/explore/MusicAssistant'
import Recommendations from '../components/explore/Recommendations'
import './Explore.css'

const genres = {
  '': 'Todos', Rock: 'Rock', Pop: 'Pop', Jazz: 'Jazz', Electronic: 'Eletrônica',
  Latin: 'Latina', 'Hip Hop': 'Hip hop', 'Funk / Soul': 'Funk / Soul',
  Reggae: 'Reggae', Blues: 'Blues', Classical: 'Clássica',
}

const sections = Object.entries(genres).filter(([value]) => value)

export default function Explore() {
  const [params, setParams] = useSearchParams()
  const selected = params.get('genero')
  const genre = Object.hasOwn(genres, selected) ? selected : ''
  const [modal, setModal] = useState(null)
  const [notice, setNotice] = useState('')

  const [loaded, setLoaded] = useState(() => new Set())
  const onReady = useCallback(value => {
    setLoaded(previous => previous.has(value) ? previous : new Set(previous).add(value))
  }, [])

  function change(value) {
    setNotice('')
    setParams(value ? { genero: value } : {}, { preventScrollReset: true })
  }

  return (
    <>
      <DashboardHeader />
      <main className="explore">
        <div className="explore-intro">
          <div>
            <span className="side-label">Lado A</span>
            <h1>Explorar</h1>
            <MusicAssistant />
          </div>
          <VinylDisc />
        </div>
        <div className="explore-catalog">
          <h2>Descubra por gênero</h2>
          <div className="explore-genres" role="group" aria-label="Gênero musical">
            {Object.entries(genres).map(([value, label]) => (
              <button key={value} aria-pressed={genre === value}
                onClick={() => change(value)}>{label}</button>
            ))}
          </div>
          {notice && <p role="status">{notice}</p>}
          {genre ? (
            !loaded.has(genre) && <LoadingBar label={'Carregando ' + genres[genre]} />
          ) : (
            <LoadingBar label="Carregando gêneros" progress={loaded.size / sections.length} />
          )}
          {sections.map(([value, label]) => (
            <Recommendations key={value} genre={value} label={label} onReady={onReady}
              visible={!genre || genre === value} focused={genre === value} onSelect={setModal} />
          ))}
        </div>
      </main>
      {modal && <AddItemModal initialRelease={modal.release} wishlist={modal.wishlist}
        onClose={() => setModal(null)}
        onAdd={() => setNotice(modal.wishlist ? 'Disco adicionado à lista de desejos.' : 'Disco adicionado à coleção.')} />}
    </>
  )
}
