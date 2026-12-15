import { useEffect, useRef, useState } from 'react'
import { Disc3, Heart } from 'lucide-react'
import { api } from '../../helpers/api'
import useLibrary from '../../helpers/useLibrary'

export default function Recommendations({ genre, page, onPage, onSelect }) {
  const params = new URLSearchParams({ page })
  if (genre) params.set('genre', genre)
  const { items, loading, error, reload } = useLibrary('/discogs/recommendations?' + params)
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

  if (loading) return <p role="status">Buscando recomendações…</p>
  if (error) return <p role="alert">{error} <button onClick={reload}>Tentar novamente</button></p>

  return (
    <section aria-label="Recomendações">
      {failure && <p role="alert">{failure}</p>}
      {!items.length && <p>Nenhuma edição encontrada. Escolha outro gênero.</p>}
      <div className="explore-grid">
        {items.map(item => (
          <article key={item.id}>
            <button className="explore-release" disabled={pending !== null} onClick={() => select(item.id, false)}>
              <span className="explore-cover">
                <Disc3 size={64} />
                {item.cover && <img src={item.cover} alt="" loading="lazy" onError={e => { e.currentTarget.hidden = true }} />}
              </span>
              <strong>{item.title}</strong>
              <span>{item.artist}</span>
              <small>{pending === item.id ? 'Abrindo…' : [item.format === 'Vinyl' ? 'Vinil' : 'CD', item.year].filter(Boolean).join(' · ')}</small>
            </button>
            <button className="explore-heart" disabled={pending !== null}
              aria-label={'Adicionar ' + item.title + ' à lista de desejos'} onClick={() => select(item.id, true)}>
              <Heart size={18} />
            </button>
          </article>
        ))}
      </div>
      <div className="explore-genres">
        {page > 1 && <button onClick={() => onPage(page - 1)}>Anterior</button>}
        {page < 100 && items.length > 0 && <button onClick={() => onPage(page + 1)}>Ver outras recomendações →</button>}
      </div>
    </section>
  )
}
