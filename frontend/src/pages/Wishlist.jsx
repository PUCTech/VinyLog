import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Disc3, Library, Plus, Trash2 } from 'lucide-react'
import LoadingBar from '../components/LoadingBar'
import DashboardHeader from '../components/dashboard/DashboardHeader'
import useLibrary from '../helpers/useLibrary'
import { api } from '../helpers/api'
import './Wishlist.css'

function Wishlist() {
  const { items, error, loading, reload } = useLibrary('/wishlist')
  const [pending, setPending] = useState(null)
  const [failure, setFailure] = useState('')
  const [notice, setNotice] = useState('')

  async function update(item, move) {
    setPending(item.id)
    setFailure('')
    setNotice('')
    try {
      const path = '/wishlist/' + item.id
      if (move) {
        const result = await api(path + '/move-to-collection', { method: 'POST' })
        setNotice(result.already_owned
          ? '“' + item.title + '” já estava na coleção e saiu da lista de desejos.'
          : '“' + item.title + '” entrou na sua coleção.')
      } else {
        await api(path, { method: 'DELETE' })
      }
      reload()
    } catch (err) {
      setFailure(err.message)
    } finally {
      setPending(null)
    }
  }

  return (
    <>
      <DashboardHeader />
      <main className="wishlist">
        <div className="wishlist-heading">
          <h1>Lista de desejos</h1>
          <Link to="/explorar?buscar=desejos"><Plus size={18} /> Buscar discos</Link>
        </div>
        {notice && <p className="wishlist-notice" role="status">
          {notice} <Link to="/dashboard">Ver minha coleção</Link>
        </p>}
        {failure && <p role="alert">{failure}</p>}
        {loading ? <LoadingBar label="Carregando lista de desejos" /> : error ? (
          <p role="alert">{error} <button onClick={reload}>Tentar novamente</button></p>
        ) : items.length === 0 ? (
          <p>Sua lista está vazia. Use o coração em Explorar para guardar os discos que deseja comprar.</p>
        ) : (
          <ul className="wishlist-list">
            {items.map(item => (
              <li key={item.id}>
                {item.cover ? <img src={item.cover} alt="" loading="lazy" /> : <Disc3 size={54} />}
                <div>
                  <h2>{item.title}</h2>
                  <span>{[item.artist, item.format, item.year].filter(Boolean).join(' · ')}</span>
                </div>
                <div className="wishlist-actions">
                  <button disabled={pending !== null} onClick={() => update(item, true)}>
                    <Library size={17} /> Mover para a coleção
                  </button>
                  <button disabled={pending !== null} onClick={() => update(item, false)}
                    aria-label={'Remover ' + item.title + ' da lista de desejos'}>
                    <Trash2 size={18} />
                  </button>
                  {pending === item.id && <LoadingBar compact label="Atualizando lista" />}
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>
    </>
  )
}

export default Wishlist
