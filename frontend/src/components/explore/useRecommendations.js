import { useEffect, useState } from 'react'
import { api } from '../../helpers/api'

export default function useRecommendations(genre, onReady) {
  const [items, setItems] = useState([])
  const [hasMore, setHasMore] = useState(true)
  const [page, setPage] = useState(1)
  const [retry, setRetry] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    const params = new URLSearchParams({ genre, page })
    api('/discogs/recommendations?' + params, { signal })
      .then(data => {
        if (signal.aborted) return
        setItems(previous => {
          const seen = new Set(previous.map(item => item.master_id || item.title + '|' + item.artist))
          return [...previous, ...data.items.filter(item => !seen.has(item.master_id || item.title + '|' + item.artist))]
        })
        setHasMore(data.has_more)
      })
      .catch(err => { if (!signal.aborted) setError(err.message) })
      .finally(() => {
        if (signal.aborted) return
        setLoading(false)
        if (page === 1) onReady(genre)
      })
    return () => controller.abort()
  }, [genre, page, retry, onReady])

  function loadMore() {
    if (loading) return
    setLoading(true)
    setError('')
    if (error) setRetry(n => n + 1)
    else setPage(n => n + 1)
  }

  return { items, loading, error, hasMore, loadMore }
}
