import { test } from 'node:test'
import assert from 'node:assert/strict'
import { api, login, register } from './src/helpers/api.js'

test('registration surfaces a duplicate email error', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ detail: 'E-mail já cadastrado' }, { status: 409 }))
  await assert.rejects(register('Ana', 'ana@example.com', 'example1'), {
    status: 409, message: 'E-mail já cadastrado',
  })
  assert.equal(fetch.mock.calls[0].arguments[0], '/api/auth/register')
})

test('parallel unauthorized requests share one refresh and retry with the new token', async t => {
  const token = access_token => Response.json({ access_token, expires_in: 1800 })
  const fetch = t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (url === '/api/auth/login') return token('old')
    if (url === '/api/auth/refresh') return token('new')
    if (options.headers.Authorization === 'Bearer new') return Response.json({ items: [] })
    return Response.json({}, { status: 401 })
  })
  await login('ana@example.com', 'example1')
  const responses = await Promise.all([api('/dashboard'), api('/wishlist')])
  assert.deepEqual(responses, [{ items: [] }, { items: [] }])
  const calls = fetch.mock.calls.filter(call => call.arguments[0] === '/api/auth/refresh')
  assert.equal(calls.length, 1)
  const options = calls[0].arguments[1]
  assert.equal(options.method, 'POST')
  assert.equal(options.credentials, 'include')
  assert.equal(options.headers['X-Vinylog'], '1')
})
