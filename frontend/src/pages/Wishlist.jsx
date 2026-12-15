import { useState } from 'react'
import { Link } from 'react-router-dom'
import { mockWishlist } from '../data/mockWishlist'
import './Wishlist.css'

const formInicial = { title: '', artist: '', format: 'Vinil' }

function Wishlist() {
  const [itens, setItens] = useState(mockWishlist)
  const [form, setForm] = useState(formInicial)
  const [erro, setErro] = useState('')

  function handleChange(e) {
    const { name, value } = e.target
    setForm({ ...form, [name]: value })
  }

  function handleSubmit(e) {
    e.preventDefault()

    if (form.title.trim() === '' || form.artist.trim() === '') {
      setErro('Informe o álbum e o artista.')
      return
    }

    setItens([{ ...form, id: Date.now() }, ...itens])
    setForm(formInicial)
    setErro('')
  }

  function removerItem(id) {
    setItens(itens.filter((item) => item.id !== id))
  }

  return (
    <main className="wishlist">
      <Link to="/dashboard" className="wishlist__back">← Minha coleção</Link>
      <h1>Os próximos da estante</h1>

      <form className="wishlist__form" onSubmit={handleSubmit}>
        <input name="title" aria-label="Álbum" placeholder="Álbum"
          value={form.title} onChange={handleChange} />
        <input name="artist" aria-label="Artista" placeholder="Artista"
          value={form.artist} onChange={handleChange} />
        <select name="format" aria-label="Formato"
          value={form.format} onChange={handleChange}>
          <option value="Vinil">Vinil</option>
          <option value="CD">CD</option>
        </select>
        <button type="submit">+ Adicionar</button>
      </form>

      {erro && <p className="wishlist__error">{erro}</p>}

      {itens.length === 0 ? (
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
  )
}

export default Wishlist