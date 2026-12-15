import LoadingBar from '../LoadingBar'
import { useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, Disc3, Heart } from 'lucide-react'
import { api } from '../../helpers/api'
import useRecommendations from './useRecommendations'

export default function Recommendations({ genre, label, visible, focused, onReady, onSelect }) {
  const { items, loading, error, hasMore, loadMore } = useRecommendations(genre, onReady)
  const [expanded, setExpanded] = useState(false)
  const section = useRef(null)
  const preview = !focused && !expanded
  const shown = preview ? items.slice(0, 6) : items
  const more = shown.length < items.length || hasMore
  const [pending, setPending] = useState(null)
  const [failure, setFailure] = useState('')

  const detailRequest = useRef(null)
  useEffect(() => () => detailRequest.current?.abort(), [])

  async function select(id, wishlist) {
    const controller = new AbortController()
    detailRequest.current = controller
    setPending(id)
    setFailure('')
    try {
      const release = await api('/discogs/releases/' + id, { signal: controller.signal })
      if (!controller.signal.aborted) onSelect({ release, wishlist })
    } catch (err) {
      if (!controller.signal.aborted) setFailure(err.message)
    } finally {
      setPending(null)
    }
  }

  function showMore() {
    if (shown.length < items.length) setExpanded(true)
    else {
      setExpanded(true)
      loadMore()
    }
  }

  function collapse() {
    setExpanded(false)
    section.current?.scrollIntoView({ block: 'start' })
  }

  if (!visible) return null
  return (
    <section className="feed-section" ref={section} aria-label={label} aria-busy={loading}>
      <div className="feed-heading">
        <h3>{label}</h3>
        {preview && more && !loading && !error && (
          <button type="button" aria-label={'Ver mais de ' + label} onClick={showMore}>
            Ver mais <ArrowDown size={15} />
          </button>
        )}
      </div>
      {failure && <p role="alert">{failure}</p>}
      {!loading && !error && !items.length && <p>Nenhuma edição encontrada.</p>}
      <div className="explore-grid">
        {shown.map(item => (
          <article key={item.id}>
            <button className="explore-release" disabled={pending !== null} onClick={() => select(item.id, false)}>
              <span className="explore-cover">
                <Disc3 size={64} />
                {item.cover && <img src={item.cover} alt="" loading="lazy" onError={e => { e.currentTarget.hidden = true }} />}
              </span>
              <strong>{item.title}</strong>
              <span>{item.artist}</span>
              <small>{pending === item.id ? <LoadingBar compact label="Abrindo disco" /> : [item.format === 'Vinyl' ? 'Vinil' : 'CD', item.year].filter(Boolean).join(' · ')}</small>
            </button>
            <button className="explore-heart" disabled={pending !== null}
              aria-label={'Adicionar ' + item.title + ' à lista de desejos'} onClick={() => select(item.id, true)}>
              <Heart size={18} />
            </button>
          </article>
        ))}
      </div>
      {loading && !items.length && (
        <div className="explore-grid feed-loading" role="status" aria-label={'Carregando ' + label}>
          {Array.from({ length: 6 }, (_, i) => <span key={i} />)}
        </div>
      )}
      {error && <p role="alert">{error} <button onClick={loadMore}>Tentar novamente</button></p>}
      {!preview && items.length > 0 && (
        <div className="feed-actions">
          {more && !error && <button disabled={loading} onClick={showMore}>
            {loading ? <LoadingBar compact label="Buscando mais discos" /> : 'Ver mais de ' + label} <ArrowDown size={15} />
          </button>}
          {!focused && <button onClick={collapse}>Ver menos <ArrowUp size={15} /></button>}
        </div>
      )}
    </section>
  )
}
