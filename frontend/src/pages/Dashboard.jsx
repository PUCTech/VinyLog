import { Search } from 'lucide-react'
import VinylDisc from '../components/landing/VinylDisc'
import LoadingBar from '../components/LoadingBar'
import { useState } from 'react'
import DashboardHeader from "../components/dashboard/DashboardHeader";
import './Dashboard.css'
import DiscCard from '../components/dashboard/DiscCard'
import FilterTabs from '../components/dashboard/FilterTabs'
import StatCard from '../components/dashboard/StatCard'
import DiscDetailModal from '../components/dashboard/DiscDetailModal'
import { useNavigate, useOutletContext } from 'react-router-dom'
import useLibrary from '../helpers/useLibrary'

function Dashboard() {
  const user = useOutletContext()
  const { items: discos, error, loading, reload } = useLibrary('/dashboard')
  const navigate = useNavigate()
  const [discoSelecionado, setDiscoSelecionado] = useState(null)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('Todos')

  const filteredDiscs = discos.filter((disc) => {
    const text = search.toLowerCase()
    const matchesSearch =
      disc.title.toLowerCase().includes(text) ||
      disc.artist.toLowerCase().includes(text)

    const matchesFilter =
      filter === 'Todos' ||
      (filter === 'Vinis' && disc.format === 'Vinil') ||
      (filter === 'CDs' && disc.format === 'CD') ||
      (filter === 'Favoritos' && disc.favorite)

    return matchesSearch && matchesFilter
  })

  const totalItems = discos.length
  const totalVinis = discos.filter((disc) => disc.format === 'Vinil').length
  const totalCDs = discos.filter((disc) => disc.format === 'CD').length
  const totalRated = discos.filter((disc) => disc.rating > 0).length

  return (
    <div>
      <DashboardHeader search={search} onSearchChange={totalItems ? setSearch : undefined} />
      <main className="collection">
        <span className="side-label">Lado B</span>
        <div className="collection-heading">
          <h1>Sua coleção, {user.name}</h1>
          {totalItems > 0 && (
            <button type="button" onClick={() => navigate('/explorar?buscar=colecao')}>
              + Adicionar Disco
            </button>
          )}
        </div>

        {loading ? (
          <LoadingBar label="Carregando coleção" />
        ) : error ? (
          <p role="alert">{error} <button onClick={reload}>Tentar novamente</button></p>
        ) : totalItems === 0 ? (
          <section className="collection-empty">
            <VinylDisc />
            <h2>Adicione seu primeiro disco</h2>
            <p>Busque um vinil ou CD que você tem em casa pelo álbum, artista ou código de barras. Depois, escolha a sua edição.</p>
            <button type="button" onClick={() => navigate('/explorar?buscar=colecao')}>
              <Search size={18} aria-hidden="true" /> Buscar discos
            </button>
          </section>
        ) : (
          <>
            <div className="collection-stats">
              <StatCard label="Total de itens" value={totalItems} caption="discos no acervo" />
              <StatCard
                label="Formatos"
                value={`${totalCDs} CDs | ${totalVinis} Vinis`}
                caption="divisão do acervo"
              />
              <StatCard label="Avaliações" value={totalRated} caption="itens avaliados" />
            </div>

            <div className="collection-catalog">
              <h2 style={{ margin: 0 }}>Catálogo</h2>
              <FilterTabs active={filter} onChange={setFilter} />
            </div>

            {filteredDiscs.length === 0 ? (
              <p style={{ color: 'var(--color-muted)' }}>Nenhum disco encontrado.</p>
            ) : (
              <div className="collection-grid">
                {filteredDiscs.map((disc) => (
                  <DiscCard
                    key={disc.id}
                    disc={disc}
                    onClick={() => setDiscoSelecionado(disc)}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </main>

      {discoSelecionado && (
        <DiscDetailModal
          disc={discoSelecionado}
          onRemoved={reload}
          onClose={() => setDiscoSelecionado(null)}
        />
      )}
    </div>
  )
}

export default Dashboard