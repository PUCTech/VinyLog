import LoadingBar from '../LoadingBar'
import { useState } from 'react'
import { api } from '../../helpers/api'
import './AddItemModal.css'

function AddItemModal({ onClose, onAdd, wishlist = false, initialRelease = null }) {
  const [q, setQuery] = useState('')
  const [format, setFormat] = useState('Vinyl')
  const [results, setResults] = useState(null)
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState(initialRelease)
  const [rating, setRating] = useState(0)
  const [review, setReview] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function run(action) {
    setBusy(true)
    setError('')
    try {
      await action()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  function search(number) {
    run(async () => {
      const params = new URLSearchParams({ q: q.trim(), format, page: number })
      setResults(await api('/discogs/search?' + params))
      setPage(number)
    })
  }

  function save() {
    run(async () => {
      await api('/library', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ release_id: selected.id, rating, review,
          destination: wishlist ? 'wishlist' : 'collection' }),
      })
      onAdd()
      onClose()
    })
  }

  return (
    <div className="modal-overlay" onClick={() => !busy && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label="Adicionar disco"
        onClick={e => e.stopPropagation()}>
        <button disabled={busy} className="modal-close" aria-label="Fechar" onClick={onClose}>×</button>
        <h2>{wishlist ? 'Lista de desejos' : 'Adicionar à coleção'}</h2>
        <form onSubmit={e => { e.preventDefault(); if (!busy) selected ? save() : search(1) }}>
          {!selected ? <>
            <label>Álbum, artista ou código de barras
              <input required maxLength={150} disabled={busy} value={q}
                onChange={e => { setQuery(e.target.value); setResults(null) }} />
            </label>
            <div className="modal-row">
              {['Vinyl', 'CD'].map(f => (
                <button key={f} type="button" disabled={busy}
                  className={format === f ? 'format active' : 'format'}
                  onClick={() => { setFormat(f); setResults(null) }}>{f === 'Vinyl' ? 'Vinil' : f}</button>
              ))}
            </div>
            <button className="modal-submit" disabled={busy || !q.trim()}>Buscar discos</button>
            {results?.results.length === 0 && <p>Nenhuma edição encontrada.</p>}
            {results?.results.map(item => (
              <div key={item.id} className="release-row">
                <button type="button" disabled={busy} onClick={() => run(async () =>
                  setSelected(await api('/discogs/releases/' + item.id)))}>
                  {item.thumb && <img src={item.thumb} alt="" width="52" height="52" />}
                  <span>{item.title}<small>{[item.year, item.country, item.catno].filter(Boolean).join(' · ')}</small></span>
                </button>
              </div>
            ))}
            {results?.pages > 1 && <div className="modal-row">
              <button type="button" className="format" disabled={busy || page === 1} onClick={() => search(page - 1)}>Anterior</button>
              <span>{page} / {results.pages}</span>
              <button type="button" className="format" disabled={busy || page === results.pages} onClick={() => search(page + 1)}>Próxima</button>
            </div>}
          </> : <>
            <button type="button" className="format" disabled={busy}
              onClick={() => { if (initialRelease) return onClose(); setSelected(null); setError(''); setRating(0); setReview('') }}>← Resultados</button>
            {selected.cover && <img src={selected.cover} alt="" width="120" />}
            <strong>{selected.title}</strong>
            <span>{selected.artists.map(a => a.name).join(', ')} · {selected.year} · {selected.format === 'Vinyl' ? 'Vinil' : 'CD'}</span>
            <details><summary>Faixas ({selected.tracks.length})</summary>
              <ol>{selected.tracks.map((track, i) => <li key={i}>{track}</li>)}</ol>
            </details>
            {!wishlist && <>
              <div className="stars-input">
                {[1, 2, 3, 4, 5].map(n => <button type="button" key={n} aria-label={n + ' estrelas'}
                  onClick={() => setRating(n === rating ? 0 : n)}>{n <= rating ? '★' : '☆'}</button>)}
              </div>
              <label>Resenha opcional (requer nota)
                <textarea rows="3" maxLength={5000} value={review} onChange={e => setReview(e.target.value)} />
              </label>
            </>}
            <button className="modal-submit" disabled={busy}>{wishlist ? 'Adicionar à lista' : 'Adicionar à coleção'}</button>
          </>}
          {busy && <LoadingBar label="Processando disco" />}
          {error && <p className="modal-error" role="alert">{error}</p>}
        </form>
      </div>
    </div>
  )
}

export default AddItemModal
