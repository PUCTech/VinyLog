import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ArrowRight, Disc3, Search, X } from 'lucide-react'
import { api } from '../../helpers/api'
import LoadingBar from '../LoadingBar'
import './CatalogSearch.css'

const formats = { '': 'Todos', Vinyl: 'Vinil', CD: 'CD' }

function Results({ query, genre, format, page, change, onSelect }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(null)
  const [retry, setRetry] = useState(0)
  const detail = useRef(null)

  useEffect(() => {
    const controller = new AbortController()
    const params = new URLSearchParams({ q: query, page })
    if (genre) params.set('genre', genre)
    if (format) params.set('format', format)
    api('/discogs/search?' + params, { signal: controller.signal })
      .then(result => { if (!controller.signal.aborted) setData(result) })
      .catch(err => { if (!controller.signal.aborted) setError(err.message) })
    return () => {
      controller.abort()
      detail.current?.abort()
    }
  }, [query, genre, format, page, retry])

  async function open(id) {
    const controller = new AbortController()
    detail.current = controller
    setPending(id)
    setError('')
    try {
      const release = await api('/discogs/releases/' + id, { signal: controller.signal })
      if (!controller.signal.aborted) onSelect(release)
    } catch (err) {
      if (!controller.signal.aborted) setError(err.message)
    } finally {
      setPending(null)
    }
  }

  return (
    <section className="catalog-results" aria-label="Resultados da busca">
      <h2>Resultados para “{query}”</h2>
      {error && <p role="alert">{error} {!data && <button onClick={() => {
        setError('')
        setRetry(n => n + 1)
      }}>Tentar novamente</button>}</p>}
      {!data && !error && <LoadingBar label="Buscando edições" />}
      {data?.results.length === 0 && <p>Nenhuma edição nesta página. Tente outro formato ou termo de busca.</p>}
      {data?.results.map(item => (
        <button type="button" className="catalog-result" key={item.id}
          disabled={pending !== null} onClick={() => open(item.id)}>
          {item.thumb ? <img src={item.thumb} alt="" loading="lazy" /> : <Disc3 size={46} />}
          <span>
            <strong>{item.title}</strong>
            <small>{[item.year, item.country, item.catno].filter(Boolean).join(' · ')}</small>
          </span>
          <b>{formats[item.format]}</b>
          {pending === item.id ? <LoadingBar compact label="Abrindo edição" /> : <ArrowRight size={18} />}
        </button>
      ))}
      {data && (data.pages > 1 || page > 1) && <div className="feed-actions">
        <button disabled={page === 1} onClick={() => change(page - 1)}>Anterior</button>
        <span>Página {page}</span>
        <button disabled={page >= data.pages} onClick={() => change(page + 1)}>Próxima</button>
      </div>}
    </section>
  )
}

export default function CatalogSearch({ genre, onSelect, onSearch }) {
  const [params, setParams] = useSearchParams()
  const input = useRef(null)
  const query = params.get('q')?.trim() || ''
  const format = Object.hasOwn(formats, params.get('formato')) ? params.get('formato') : ''
  const page = Math.min(500, Math.max(1, parseInt(params.get('pagina'), 10) || 1))
  const destination = params.get('buscar')

  useEffect(() => {
    if (destination || query) {
      input.current.scrollIntoView({ block: 'center' })
      if (!query) input.current.focus({ preventScroll: true })
    }
  }, [destination, query, page])

  function change(term, medium, number = 1) {
    onSearch()
    const next = new URLSearchParams(params)
    next.delete('pagina')
    if (number > 1) next.set('pagina', number)
    if (medium) next.set('formato', medium)
    else next.delete('formato')
    if (term) next.set('q', term)
    else next.delete('q')
    setParams(next, { preventScrollReset: true })
  }

  return (
    <div className="catalog-search">
      <form role="search" onSubmit={e => {
        e.preventDefault()
        change(input.current.value.trim(), format)
      }}>
        <Search size={21} aria-hidden="true" />
        <input ref={input} type="search" key={query} defaultValue={query} required maxLength={150}
          aria-label="Buscar no catálogo" placeholder="Álbum, artista ou código de barras" />
        <button type="submit">Buscar</button>
      </form>
      <div className="catalog-options">
        <div className="explore-genres" role="group" aria-label="Formato do disco">
          {Object.entries(formats).map(([value, label]) => (
            <button key={value} aria-pressed={format === value}
              onClick={() => change(query, value)}>{label}</button>
          ))}
        </div>
        {query && <button className="catalog-clear" onClick={() => change('', '')}>
          <X size={16} /> Limpar busca
        </button>}
      </div>
      {query && <Results genre={genre} key={[query, genre, format, page].join(':')} query={query} format={format} page={page}
        change={number => change(query, format, number)}
        onSelect={release => onSelect({ release, wishlist: destination === 'desejos' })} />}
    </div>
  )
}
