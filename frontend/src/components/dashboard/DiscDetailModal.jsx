import { useEffect, useRef, useState } from 'react'
import { Trash2, X } from 'lucide-react'
import { api } from '../../helpers/api'
import LoadingBar from '../LoadingBar'
import './DiscDetailModal.css'

function DiscDetailModal({ disc, onClose, onRemoved }) {
  const [confirming, setConfirming] = useState(false)
  const [removing, setRemoving] = useState(false)
  const [error, setError] = useState('')
  const dialog = useRef(null)

  useEffect(() => {
    const element = dialog.current
    element.showModal()
    return () => element.close()
  }, [])

  async function remove() {
    if (removing) return
    setRemoving(true)
    setError('')
    try {
      await api('/collection/' + disc.id, { method: 'DELETE' })
    } catch (err) {
      if (err.status !== 404) {
        setError(err.message)
        setRemoving(false)
        return
      }
    }
    await onRemoved?.()
    onClose()
  }

  const rating = disc.rating || 0
  const stars = '★'.repeat(rating) + '☆'.repeat(5 - rating)
  const tracks = disc.tracks || []

  return (
    <dialog
      className="detail-dialog"
      ref={dialog}
      aria-labelledby="detail-title"
      onCancel={event => {
        event.preventDefault()
        if (!removing) onClose()
      }}
      onClick={event => {
        if (event.target === dialog.current && !removing) onClose()
      }}
    >
      <div className="detail-sheet">
        <button type="button" className="detail-close" disabled={removing} aria-label="Fechar" onClick={onClose}>
          <X size={19} />
        </button>

        <div className="detail-scroll">
          <header className="detail-top">
            <div className="detail-cover">
              {disc.cover ? (
                <img src={disc.cover} alt={`Capa de ${disc.title}`} />
              ) : (
                <div className="detail-cover-empty">♪</div>
              )}
            </div>

            <div className="detail-info">
              <span className={disc.format === 'Vinil' ? 'detail-badge detail-badge--vinil' : 'detail-badge detail-badge--cd'}>
                {disc.format}
              </span>
              <h2 id="detail-title">{disc.title}</h2>
              <p className="detail-meta">{disc.artist} · {disc.year}</p>
            </div>
          </header>

          <div className="detail-body">
            <section>
              <h3>Faixas</h3>
              {tracks.length === 0 ? (
                <p className="detail-empty">Faixas não informadas.</p>
              ) : (
                <ol className="detail-tracks">
                  {tracks.map((track, index) => (
                    <li key={index}>{track}</li>
                  ))}
                </ol>
              )}
            </section>

            <section>
              <h3>Resenha</h3>
              <div className="detail-stars" aria-label={`${rating} de 5 estrelas`}>{stars}</div>
              <p>{disc.review || 'Sem resenha ainda.'}</p>
            </section>
          </div>
        </div>

        <footer className="detail-footer">
          {error && <p className="detail-error" role="alert">{error}</p>}
          {confirming ? (
            <div className="detail-confirm">
              <p>Remover <strong>{disc.title}</strong> da sua coleção?</p>
              <div className="detail-actions">
                <button type="button" disabled={removing} onClick={() => { setConfirming(false); setError('') }}>
                  Cancelar
                </button>
                <button type="button" className="confirm-remove" disabled={removing} onClick={remove}>
                  {removing ? <LoadingBar compact label="Removendo disco" /> : 'Confirmar remoção'}
                </button>
              </div>
            </div>
          ) : (
            <button type="button" className="remove-trigger" disabled={removing} onClick={() => setConfirming(true)}>
              <Trash2 size={16} /> Remover da coleção
            </button>
          )}
        </footer>
      </div>
    </dialog>
  )
}

export default DiscDetailModal