import './AddItemModal.css'
import './DiscDetailModal.css'

function DiscDetailModal({ disc, onClose }) {
  const rating = disc.rating || 0
  const stars = '★'.repeat(rating) + '☆'.repeat(5 - rating)
  const tracks = disc.tracks || []

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal detail-modal" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal-close" onClick={onClose}>×</button>

        <div className="detail-top">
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
            <h2>{disc.title}</h2>
            <p className="detail-meta">{disc.artist} · {disc.year}</p>
            <p><strong>Gravadora:</strong> {disc.label || 'Não informada'}</p>
          </div>
        </div>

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

        <h3>Resenha</h3>
        <div className="detail-stars">{stars}</div>
        <p>{disc.review || 'Sem resenha ainda.'}</p>
      </div>
    </div>
  )
}

export default DiscDetailModal