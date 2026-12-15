import { useEffect, useState } from 'react'
import { api } from './api'

export default function useLibrary(path) {
  const [items, setItems] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [version, setVersion] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    api(path, { signal })
      .then(data => { if (!signal.aborted) setItems(data.items) })
      .catch(err => { if (!signal.aborted) setError(err.message) })
      .finally(() => { if (!signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [path, version])

  function reload() {
    setError('')
    setLoading(true)
    setVersion(v => v + 1)
  }
  return { items, error, loading, reload }
}
