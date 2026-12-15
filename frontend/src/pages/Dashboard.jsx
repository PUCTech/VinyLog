import { useState } from 'react'
import DashboardHeader from "../components/dashboard/DashboardHeader";
import './Dashboard.css'
import DiscCard from '../components/dashboard/DiscCard'
import FilterTabs from '../components/dashboard/FilterTabs'
import StatCard from '../components/dashboard/StatCard'
import AddItemModal from '../components/dashboard/AddItemModal'
import DiscDetailModal from '../components/dashboard/DiscDetailModal'
import { useOutletContext } from 'react-router-dom'
import useLibrary from '../helpers/useLibrary'

function Dashboard() {
  const user = useOutletContext()
  const { items: discos, error, loading, reload } = useLibrary('/dashboard')
  const [modalAberto, setModalAberto] = useState(false)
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
      <DashboardHeader search={search} onSearchChange={setSearch} />
      <main style={{ padding: '32px' }}>
        <div className="collection-heading">
          <h1>Sua coleção, {user.name}</h1>
          <button type="button" onClick={() => setModalAberto(true)}>
            + Adicionar Disco
          </button>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '20px',
            margin: '24px 0 32px',
          }}
        >
          <StatCard label="Total de itens" value={totalItems} caption="discos no acervo" />
          <StatCard
            label="Formatos"
            value={`${totalCDs} CDs | ${totalVinis} Vinis`}
            caption="divisão do acervo"
          />
          <StatCard label="Avaliações" value={totalRated} caption="itens avaliados" />
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            marginBottom: '20px',
          }}
        >
          <h2 style={{ margin: 0 }}>Catálogo</h2>
          <FilterTabs active={filter} onChange={setFilter} />
        </div>

        {loading ? <p>Carregando coleção…</p> : error ? <p role="alert">{error} <button onClick={reload}>Tentar novamente</button></p> : filteredDiscs.length === 0 ? (
          <p style={{ color: 'var(--color-muted)' }}>Nenhum disco encontrado.</p>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
              gap: '20px',
            }}
          >
            {filteredDiscs.map((disc) => (
              <DiscCard
                key={disc.id}
                disc={disc}
                onClick={() => setDiscoSelecionado(disc)}
              />
            ))}
          </div>
        )}
      </main>

      {modalAberto && (
        <AddItemModal
          onClose={() => setModalAberto(false)}
          onAdd={reload}
        />
      )}

      {discoSelecionado && (
        <DiscDetailModal
          disc={discoSelecionado}
          onClose={() => setDiscoSelecionado(null)}
        />
      )}
    </div>
  )
}

export default Dashboard