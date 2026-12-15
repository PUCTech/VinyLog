const base = import.meta.env?.VITE_API_URL || '/api'
let access = null
let pendingRefresh
const channel = typeof window !== 'undefined' && window.BroadcastChannel
  ? new BroadcastChannel('vinylog-session') : null
if (channel) channel.onmessage = expired

// Serialize cookie rotation across tabs on the same origin.
function exclusive(action) {
  return globalThis.navigator?.locks
    ? navigator.locks.request('vinylog-session', action)
    : action()
}

async function request(path, options) {
  let response
  try {
    response = await fetch(base + path, { credentials: 'include', ...options })
  } catch {
    throw new Error('Não foi possível conectar ao servidor. Tente novamente.')
  }
  const data = await response.json().catch(() => null)
  if (!response.ok || !data) {
    const detail = typeof data?.detail === 'string' ? data.detail : null
    const fallback = response.status === 422 ? 'Confira os campos informados.' : 'Serviço indisponível. Tente novamente.'
    throw Object.assign(new Error(detail || fallback), { status: response.status })
  }
  return data
}

function post(path, body) {
  return request(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Vinylog': '1' },
    body: JSON.stringify(body),
  })
}

export function register(name, email, password) {
  return post('/auth/register', { name, email, password })
}

function remember({ access_token, expires_in }) {
  if (!access_token || !Number.isFinite(expires_in)) throw new Error('Resposta de login inválida.')
  access = { token: access_token, expires: Date.now() + expires_in * 1000 }
  return access
}

export async function login(email, password) {
  await exclusive(async () => {
    remember(await post('/auth/login', { email, password }))
    channel?.postMessage('login')
  })
}

export async function logout() {
  await pendingRefresh?.catch(() => {})
  await exclusive(() => post('/auth/logout'))
  channel?.postMessage('logout')
  access = null
}

function expired() {
  access = null
  window.dispatchEvent(new Event('session-expired'))
}

function refresh() {
  if (!pendingRefresh) {
    pendingRefresh = exclusive(() => post('/auth/refresh')).then(remember).catch(error => {
      if (error.status === 401) expired()
      throw error
    }).finally(() => { pendingRefresh = null })
  }
  return pendingRefresh
}

export async function api(path, options = {}) {
  const session = access && access.expires > Date.now() + 15000 ? access : await refresh()
  const send = current => request(path, {
    ...options,
    headers: { ...options.headers, Authorization: 'Bearer ' + current.token },
  })
  try {
    return await send(session)
  } catch (error) {
    if (error.status !== 401 || options.signal?.aborted || !access) throw error
    const renewed = session === access ? await refresh() : access
    try {
      return await send(renewed)
    } catch (retryError) {
      if (retryError.status === 401) expired()
      throw retryError
    }
  }
}
