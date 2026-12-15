import { ChevronDown } from 'lucide-react'
import LoadingBar from '../components/LoadingBar'
import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import DashboardHeader from '../components/dashboard/DashboardHeader'
import AddItemModal from '../components/dashboard/AddItemModal'
import VinylDisc from '../components/landing/VinylDisc'
import CatalogSearch from '../components/explore/CatalogSearch'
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
  const searching = Boolean(params.get('q')?.trim())
  const selected = params.get('genero')
  const genre = Object.hasOwn(genres, selected) ? selected : ''
  const [open, setOpen] = useState(false)
  const [modal, setModal] = useState(null)
  const [notice, setNotice] = useState('')

  const [loaded, setLoaded] = useState(() => new Set())
  const onReady = useCallback(value => {
    setLoaded(previous => previous.has(value) ? previous : new Set(previous).add(value))
  }, [])

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(''), 3500)
    return () => clearTimeout(timer)
  }, [notice])

  function change(value) {
    setNotice('')
    setOpen(false)
    const next = new URLSearchParams(params)
    next.delete('pagina')
    if (value) next.set('genero', value)
    else next.delete('genero')
    setParams(next, { preventScrollReset: true })
    document.getElementById('catalogo').scrollIntoView({ block: 'start' })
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
        <div className="explore-catalog" id="catalogo">
          <aside className="genre-sidebar" aria-label="Gêneros musicais">
            <h2>Gêneros</h2>
            <button className="genre-toggle" aria-controls="genre-list" aria-expanded={open}
              onClick={() => setOpen(!open)}>
              Gêneros · {genres[genre]} <ChevronDown size={18} />
            </button>
            <div id="genre-list" className="genre-list" role="group" aria-label="Gênero musical">
              {Object.entries(genres).map(([value, label]) => (
                <button key={value} aria-pressed={genre === value}
                  onClick={() => change(value)}>{label}</button>
              ))}
            </div>
          </aside>
          <div className="catalog-content">
            <CatalogSearch genre={genre} onSelect={setModal} onSearch={() => setNotice('')} />
            {notice && <p className="catalog-notice" role="status">{notice}</p>}
            <div className="genre-feed" hidden={searching}>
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
          </div>
        </div>
      </main>
      {modal && <AddItemModal release={modal.release} wishlist={modal.wishlist}
        onClose={() => setModal(null)}
        onAdd={wishlist => setNotice(wishlist ? 'Disco adicionado à lista de desejos.' : 'Disco adicionado à coleção.')} />}
    </>
  )
}
