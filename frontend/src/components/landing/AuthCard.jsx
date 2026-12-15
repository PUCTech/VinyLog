import LoadingBar from '../LoadingBar'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { login, register } from '../../helpers/api'
import './AuthCard.css'

function AuthCard({ aba, setAba }) {
  const [loading, setLoading] = useState(false)
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const navigate = useNavigate()

  function trocarAba(novaAba) {
    setAba(novaAba)
    setErro('')
  }

  async function handleSubmit(event) {
    event.preventDefault()

    if (aba === 'criar' && nome.trim() === '') {
      setErro('Informe seu nome.')
      return
    }
    if (!email.includes('@')) {
      setErro('Informe um e-mail válido.')
      return
    }
    if (aba === 'criar' && senha.length < 8) {
      setErro('A senha precisa ter pelo menos 8 caracteres.')
      return
    }

    setErro('')
    setLoading(true)
    try {
      if (aba === 'criar') {
        await register(nome.trim(), email.trim(), senha)
        setAba('entrar')
      }
      await login(email.trim(), senha)
      navigate('/explorar', { replace: true })
    } catch (error) {
      setErro(error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="auth" id="entrar">
      <div className="auth-card">
        <div className="auth-tabs">
          <button
            type="button" disabled={loading}
            className={aba === 'criar' ? 'auth-tab active' : 'auth-tab'}
            onClick={() => trocarAba('criar')}
          >
            Criar conta
          </button>
          <button
            type="button" disabled={loading}
            className={aba === 'entrar' ? 'auth-tab active' : 'auth-tab'}
            onClick={() => trocarAba('entrar')}
          >
            Entrar
          </button>
        </div>

        <h3>{aba === 'criar' ? 'Comece sua coleção' : 'Bem-vindo novamente'}</h3>

        <form onSubmit={handleSubmit}>
          {aba === 'criar' && (
            <label>
              Nome
              <input
                type="text" required maxLength={150} autoComplete="name"
                placeholder="Seu nome"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
              />
            </label>
          )}

          <label>
            E-mail
            <input
              type="email" required autoComplete="email"
              placeholder="voce@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>

          <label>
            Senha
            <input
              type="password" required maxLength={256}
              autoComplete={aba === 'criar' ? 'new-password' : 'current-password'}
              placeholder="••••••"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
            />
          </label>

          {erro && <p role="alert" className="auth-error">{erro}</p>}

          <button type="submit" disabled={loading} className="auth-submit">
            {loading ? <LoadingBar compact label="Autenticando" /> : aba === 'criar' ? 'Criar conta' : 'Entrar'}
          </button>

          {aba === 'entrar' && (
            <a href="#entrar" className="auth-forgot">Esqueci minha senha</a>
          )}
        </form>
      </div>
    </section>
  )
}

export default AuthCard