import LoadingBar from '../components/LoadingBar'
import DashboardHeader from '../components/dashboard/DashboardHeader'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import useLibrary from '../helpers/useLibrary'
import { api } from '../helpers/api'
import AddItemModal from '../components/dashboard/AddItemModal'
import './Wishlist.css'

function Wishlist() {
  const { items: itens, error, loading, reload } = useLibrary('/wishlist')
  const [modal, setModal] = useState(false)
  const [erro, setErro] = useState('')

  async function removerItem(id) {
    try {
      await api('/wishlist/' + id, { method: 'DELETE' })
      setErro('')
      reload()
    } catch (err) {
      setErro(err.message)
    }
  }

  return (
    <>
      <DashboardHeader />
      <main className="wishlist">
        <Link to="/dashboard" className="wishlist__back">← Minha coleção</Link>
        <h1>Os próximos da estante</h1>

        <div className="wishlist__form">
          <button onClick={() => setModal(true)}>+ Adicionar</button>
        </div>
        {modal && <AddItemModal wishlist onAdd={reload} onClose={() => setModal(false)} />}
        {erro && <p className="wishlist__error">{erro}</p>}

        {loading ? <LoadingBar label="Carregando lista de desejos" /> : error ? <p role="alert">{error}</p> : itens.length === 0 ? (
          <p className="wishlist__empty">Sua lista está vazia.</p>
        ) : (
          <ul className="wishlist__list">
            {itens.map((item) => (
              <li key={item.id} className="wishlist__item">
                <div>
                  <h2>{item.title}</h2>
                  <p>{item.artist} · {item.format}</p>
                </div>
                <button type="button" onClick={() => removerItem(item.id)}
                  aria-label={`Remover ${item.title}`}>
                  🗑️
                </button>
              </li>
            ))}
          </ul>
        )}
      </main>
    </>
  )
}

export default Wishlist