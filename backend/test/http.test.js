import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { app } from '../src/index.js'
import { configured } from '../src/supabase.js'

let server
let baseUrl

before(async () => {
  server = createServer(app)
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  baseUrl = `http://127.0.0.1:${server.address().port}`
})

after(async () => {
  if (server) await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))
})

test('health endpoint reports API and database configuration state', async () => {
  const response = await fetch(`${baseUrl}/api/health`)
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), {
    ok: true,
    service: 'campus-issue-reporter-api',
    supabaseConfigured: configured
  })
})

test('database-backed API routes fail clearly when Supabase is not configured', async (context) => {
  if (configured) {
    context.skip('This no-credentials configuration test only applies when Supabase is not configured.')
    return
  }

  const stats = await fetch(`${baseUrl}/api/stats`)
  assert.equal(stats.status, 503)
  assert.match((await stats.json()).error, /Backend is missing SUPABASE_URL/)

  const update = await fetch(`${baseUrl}/api/issues/test-id/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'resolved' })
  })
  assert.equal(update.status, 503)

  const exportResponse = await fetch(`${baseUrl}/api/issues/export.csv`)
  assert.equal(exportResponse.status, 503)
})

test('unknown API paths return the configured database gate or JSON 404', async () => {
  const response = await fetch(`${baseUrl}/api/not-a-route`)
  if (!configured) {
    assert.equal(response.status, 503)
    assert.match((await response.json()).error, /Backend is missing SUPABASE_URL/)
    return
  }
  assert.equal(response.status, 404)
  assert.deepEqual(await response.json(), { error: 'Not found' })
})
