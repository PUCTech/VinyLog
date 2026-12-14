import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import './AuthCard.css'

function AuthCard() {
  const [aba, setAba] = useState('criar')   
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const navigate = useNavigate()

  function trocarAba(novaAba) {
    setAba(novaAba)
    setErro('')
  }

  function handleSubmit(event) {
    event.preventDefault()

    if (aba === 'criar' && nome.trim() === '') {
      setErro('Informe seu nome.')
      return
    }
    if (!email.includes('@')) {
      setErro('Informe um e-mail válido.')
      return
    }
    if (senha.length < 6) {
      setErro('A senha precisa ter pelo menos 6 caracteres.')
      return
    }

    setErro('')
    navigate('/dashboard')
  }

  return (
    <section className="auth" id="entrar">
      <div className="auth-card">
        <div className="auth-tabs">
          <button
            type="button"
            className={aba === 'criar' ? 'auth-tab active' : 'auth-tab'}
            onClick={() => trocarAba('criar')}
          >
            Criar conta
          </button>
          <button
            type="button"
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
                type="text"
                placeholder="Seu nome"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
              />
            </label>
          )}

          <label>
            E-mail
            <input
              type="email"
              placeholder="voce@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>

          <label>
            Senha
            <input
              type="password"
              placeholder="••••••"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
            />
          </label>

          {erro && <p className="auth-error">{erro}</p>}

          <button type="submit" className="auth-submit">
            {aba === 'criar' ? 'Criar conta' : 'Entrar'}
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