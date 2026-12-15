import { useEffect, useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { api } from '../../helpers/api'
import LoadingBar from '../LoadingBar'
import './SimilarAlbums.css'

export default function SimilarAlbums({ release }) {
  const [albums, setAlbums] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => {
    if (albums || error) return
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const data = await api('/assistant/similar', {
          method: 'POST',
          signal: controller.signal,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: release.title,
            artist: release.artists.map(a => a.name).join(', '),
          }),
        })
        if (!controller.signal.aborted) setAlbums(data.albums)
      } catch (err) {
        if (!controller.signal.aborted) setError(err.message)
      }
    }, 0)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [albums, error, release])

  return (
    <div className="similar-albums">
      <div aria-live="polite">
        {error ? <p role="alert">{error} <button type="button" onClick={() => setError('')}>Tentar novamente</button></p>
          : !albums ? <LoadingBar label="Buscando álbuns similares" />
          : albums.length === 0 ? <p>Não encontrei sugestões para este álbum.</p>
          : albums.map(album => (
            <Link key={album.title} target="_blank" rel="noopener noreferrer"
              to={'/explorar?' + new URLSearchParams({ q: album.artist + ' ' + album.title })}
              title="Buscar edições em outra aba">
              <strong>{album.title}</strong>
              <span>{album.artist}</span>
              <small>{album.reason}</small>
              <b>Ver edições <ArrowUpRight size={14} aria-hidden="true" /></b>
            </Link>
          ))}
      </div>
    </div>
  )
}
