import { useEffect, useRef, useState } from 'react'
import { Heart, ListMusic, Plus, Sparkles, Star, X } from 'lucide-react'
import SimilarAlbums from './SimilarAlbums'
import LoadingBar from '../LoadingBar'
import { api } from '../../helpers/api'
import './AddItemModal.css'

export default function AddItemModal({ onClose, onAdd, wishlist = false, release }) {
  const [panel, setPanel] = useState('tracks')
  const [requested, setRequested] = useState(false)
  const dialog = useRef(null)
  const [rating, setRating] = useState(0)
  const [review, setReview] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const hasReview = Boolean(rating || review.trim())
  const invalidReview = !rating && Boolean(review.trim())

  useEffect(() => {
    const element = dialog.current
    element.showModal()
    return () => element.close()
  }, [])

  async function save(toWishlist) {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await api('/library', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          release_id: release.id,
          destination: toWishlist ? 'wishlist' : 'collection',
          rating: toWishlist ? 0 : rating,
          review: toWishlist ? '' : review,
        }),
      })
      onAdd(toWishlist)
      onClose()
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <dialog className="edition-dialog" ref={dialog} aria-labelledby="edition-title"
      onCancel={e => { e.preventDefault(); if (!busy) onClose() }}
      onClick={e => { if (e.target === dialog.current && !busy) onClose() }}>
      <div className="edition-sheet">
        <button className="edition-close" type="button" disabled={busy} aria-label="Fechar" onClick={onClose}>
          <X size={19} />
        </button>
        <div className="edition-scroll">
          <header className="edition-hero">
            <div className="edition-art">
              {release.cover && <img src={release.cover} alt="" onError={e => { e.currentTarget.hidden = true }} />}
            </div>
            <div>
              <span className="edition-format">{release.format === 'Vinyl' ? 'Vinil' : 'CD'}</span>
              <h2 id="edition-title">{release.title}</h2>
              <p>{release.artists.map(a => a.name).join(', ')}</p>
              <small>{[release.year, release.country, release.catno].filter(Boolean).join(' · ')}</small>
            </div>
          </header>
          <div className="edition-tabs" role="group" aria-label="Informações do álbum">
            <button aria-pressed={panel === 'tracks'} onClick={() => setPanel('tracks')}>
              <ListMusic size={17} /> Faixas ({release.tracks.length})
            </button>
            <button aria-pressed={panel === 'similar'} onClick={() => { setRequested(true); setPanel('similar') }}>
              <Sparkles size={16} /> Similares com IA
            </button>
            {!wishlist && <button aria-pressed={panel === 'review'} onClick={() => setPanel('review')}>
              <Star size={16} fill={rating ? 'currentColor' : 'none'} /> Avaliar
            </button>}
          </div>
          <div className="edition-body">
            {panel === 'tracks' && (release.tracks.length ? (
              <ol className="edition-tracks">
                {release.tracks.map((track, i) => <li key={i}>{track}</li>)}
              </ol>
            ) : <p>Esta edição não tem faixas cadastradas.</p>)}
            {requested && <div hidden={panel !== 'similar'}><SimilarAlbums release={release} /></div>}
            {panel === 'review' && (
              <div className="edition-review">
                <strong>Que nota você dá ao álbum?</strong>
                <div className="edition-stars">
                  {[1, 2, 3, 4, 5].map(n => <button type="button" key={n} aria-label={n + ' estrelas'}
                    aria-pressed={rating === n} disabled={busy} onClick={() => setRating(n === rating ? 0 : n)}>
                    <Star fill={rating >= n ? 'currentColor' : 'none'} />
                  </button>)}
                  {rating > 0 && <span>{rating}/5</span>}
                </div>
                <label>Resenha opcional
                  <textarea placeholder="O que chamou sua atenção neste disco?" rows="3" disabled={busy}
                    maxLength={5000} value={review} onChange={e => setReview(e.target.value)} />
                </label>
                <small>A avaliação será salva ao adicionar o disco à coleção.</small>
              </div>
            )}
          </div>
        </div>
        <footer className="edition-footer">
          {invalidReview && <p role="alert">Escolha uma nota em Avaliar para salvar a resenha.</p>}
          {error && <p role="alert">{error}</p>}
          {busy && <LoadingBar label="Salvando disco" />}
          <div className="edition-actions">
            <button disabled={busy || invalidReview} onClick={() => save(wishlist)}>
              {wishlist ? <Heart size={18} /> : <Plus size={18} />}
              {wishlist ? 'Adicionar à lista de desejos' : 'Adicionar à coleção'}
            </button>
            {!wishlist && !hasReview && <button disabled={busy} onClick={() => save(true)}>
              <Heart size={17} /> Lista de desejos
            </button>}
          </div>
        </footer>
      </div>
    </dialog>
  )
}
