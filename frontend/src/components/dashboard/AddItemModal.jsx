import { useState } from 'react'
import './AddItemModal.css'

const formInicial = {
  title: '',
  artist: '',
  year: '',
  label: '',
  format: 'Vinil',
  rating: 0,
  review: '',
}

function AddItemModal({ onClose, onAdd }) {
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

    onAdd({
      ...form,
      id: Date.now(),
      year: Number(form.year) || null,
      favorite: false,
    })
    onClose()
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal-close" onClick={onClose}>×</button>

        <h2>Adicionar item à coleção</h2>

        <form onSubmit={handleSubmit}>
          <label>
            Álbum
            <input name="title" placeholder="Ex.: Clube da Esquina"
              value={form.title} onChange={handleChange} />
          </label>

          <label>
            Artista
            <input name="artist" placeholder="Ex.: Milton Nascimento & Lô Borges"
              value={form.artist} onChange={handleChange} />
          </label>

          <div className="modal-row">
            <label>
              Ano
              <input name="year" type="number" placeholder="1972"
                value={form.year} onChange={handleChange} />
            </label>
            <label>
              Gravadora
              <input name="label" placeholder="Ex.: EMI-Odeon"
                value={form.label} onChange={handleChange} />
            </label>
          </div>

          <div className="modal-field">
            <span>Formato</span>
            <div className="modal-row">
              <button type="button"
                className={form.format === 'Vinil' ? 'format active' : 'format'}
                onClick={() => setForm({ ...form, format: 'Vinil' })}>
                Vinil
              </button>
              <button type="button"
                className={form.format === 'CD' ? 'format active' : 'format'}
                onClick={() => setForm({ ...form, format: 'CD' })}>
                CD
              </button>
            </div>
          </div>

          <div className="modal-field">
            <span>Classificação</span>
            <div className="stars-input">
              {[1, 2, 3, 4, 5].map((n) => (
                <button type="button" key={n}
                  onClick={() => setForm({ ...form, rating: n })}>
                  {n <= form.rating ? '★' : '☆'}
                </button>
              ))}
            </div>
          </div>

          <label>
            Resenha
            <textarea name="review" rows="3"
              placeholder="Escreva o que aquele álbum significa pra você."
              value={form.review} onChange={handleChange} />
          </label>

          {erro && <p className="modal-error">{erro}</p>}

          <button type="submit" className="modal-submit">Adicionar à coleção</button>
        </form>
      </div>
    </div>
  )
}

export default AddItemModal