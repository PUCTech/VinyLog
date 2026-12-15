import LoadingBar from '../LoadingBar'
import { useEffect, useRef, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { ArrowUp, AudioLines, Check, Plus } from 'lucide-react'
import { api } from '../../helpers/api'
import './MusicAssistant.css'

function ReleaseOption({ release, saved, saving, onAdd }) {
  return (
    <div className="assistant-release">
      {release.thumb && <img src={release.thumb} alt="" width="52" height="52" />}
      <div>
        <a href={'https://www.discogs.com/release/' + release.id} target="_blank" rel="noreferrer">
          <strong>{release.title}</strong>
        </a>
        <small>{[release.medium, release.year && `edição de ${release.year}`, release.country, release.catno].filter(Boolean).join(' · ')}</small>
      </div>
      <button type="button" disabled={saved || saving !== null} onClick={() => onAdd(release.id)}>
        {saved ? <Check size={16} /> : <Plus size={16} />}
        {saved ? 'Na coleção' : saving === release.id ? <LoadingBar compact label="Salvando disco" /> : 'Adicionar à coleção'}
      </button>
    </div>
  )
}

export default function MusicAssistant() {
  const user = useOutletContext()
  const [input, setInput] = useState('')
  const [turns, setTurns] = useState([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(null)
  const [saved, setSaved] = useState([])
  const log = useRef(null)

  useEffect(() => {
    const box = log.current
    if (!box) return
    const last = box.lastElementChild
    box.scrollTop = Math.min(box.scrollHeight, last?.offsetTop || 0)
  }, [turns, busy])

  async function send(event) {
    event.preventDefault()
    const message = input.trim()
    if (!message || busy) return
    setError('')
    setBusy(true)
    setInput('')
    setTurns([...turns, { message }])
    try {
      const result = await api('/assistant/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, history: turns.slice(-4).map(t => t.message) }),
      })
      setTurns([...turns.slice(-19), { ...result, message }])
    } catch (err) {
      setError(err.message)
      setInput(message)
      setTurns(turns)
    } finally {
      setBusy(false)
    }
  }

  async function add(releaseId) {
    setSaving(releaseId)
    setError('')
    try {
      await api('/library', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ release_id: releaseId, destination: 'collection' }),
      })
      setSaved(ids => [...ids, releaseId])
    } catch (err) {
      if (err.status === 409) setSaved(ids => [...ids, releaseId])
      else setError(err.message)
    } finally {
      setSaving(null)
    }
  }

  return (
    <section className="music-assistant" aria-label="Assistente musical">
      <div className="assistant-greeting">
        <AudioLines size={24} aria-hidden="true" />
        <strong>Oi, {user.name.trim().split(/\s+/)[0]}! O que vamos ouvir hoje?</strong>
        {turns.length > 0 && <button type="button" disabled={busy || saving !== null}
          onClick={() => { setTurns([]); setError('') }}>Limpar conversa</button>}
      </div>
      {turns.length > 0 && <div className="assistant-log" ref={log} role="log" aria-label="Conversa">
        {turns.map((turn, index) => (
          <div key={index} className="assistant-turn">
            <p>{turn.message}</p>
            <div>{turn.reply || <LoadingBar label="Consultando o assistente" />}</div>
            {turn.releases?.map(release => (
              <ReleaseOption key={release.id} release={release} saved={saved.includes(release.id)}
                saving={saving} onAdd={add} />
            ))}
          </div>
        ))}
      </div>}
      {error && <p role="alert">{error}</p>}
      <form onSubmit={send}>
        <input aria-label="Pergunte sobre músicas e discos" placeholder="Pergunte sobre um disco…"
          maxLength={600} value={input} readOnly={busy} onChange={e => setInput(e.target.value)} />
        <button type="submit" disabled={busy || !input.trim()} aria-label="Enviar mensagem">
          <ArrowUp size={21} />
        </button>
      </form>
      {turns.some(turn => turn.releases?.length) && (
        <footer className="assistant-credit" lang="en">
          Data provided by <a href="https://www.discogs.com/" target="_blank" rel="noreferrer">Discogs</a>.
        </footer>
      )}
    </section>
  )
}
