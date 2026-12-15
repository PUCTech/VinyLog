const base = import.meta.env.VITE_API_URL || '/api'
const key = 'vinylog.auth'

async function request(path, options) {
  let response
  try {
    response = await fetch(base + path, options)
  } catch {
    throw new Error('Não foi possível conectar ao servidor. Tente novamente.')
  }
  const data = await response.json().catch(() => null)
  if (response.status === 401 && path === '/auth/me') return null
  if (!response.ok || !data) {
    if (response.status === 422) throw new Error('Confira o nome, o e-mail e a senha.')
    throw new Error(typeof data?.detail === 'string' ? data.detail : 'Serviço indisponível. Tente novamente.')
  }
  return data
}

function post(path, body) {
  return request(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

export function register(name, email, password) {
  return post('/auth/register', { name, email, password })
}

export async function login(email, password) {
  const { access_token, expires_in } = await post('/auth/login', { email, password })
  if (!access_token || !Number.isFinite(expires_in)) throw new Error('Resposta de login inválida.')
  sessionStorage.setItem(key, JSON.stringify({ token: access_token, expires: Date.now() + expires_in * 1000 }))
}

export function logout() {
  sessionStorage.removeItem(key)
}

export function getSession() {
  return JSON.parse(sessionStorage.getItem(key))
}

export function getUser(token, signal) {
  return request('/auth/me', { headers: { Authorization: 'Bearer ' + token }, signal })
}
