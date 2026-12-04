import { describe, expect, it, vi } from 'vitest'
import worker from '../cloudflare/worker.js'

// cloudflare/worker.js sends /api/pdf to the past-paper proxy (the Netlify
// function, netlify/functions/pdf.mjs) and every other request to the
// static assets. The proxy requests below are refused before anything is
// fetched, so the tests need no network.
const env = { ASSETS: { fetch: vi.fn(async () => new Response('asset')) } }
const get = (path) => worker.fetch(new Request(`https://gradelab.test${path}`), env)
const pdf = (url) => get('/api/pdf?url=' + encodeURIComponent(url))

describe('Cloudflare Worker', () => {
  it('rejects a missing or malformed url', async () => {
    expect((await get('/api/pdf')).status).toBe(400)
    expect((await pdf('not a url')).status).toBe(400)
  })

  it('refuses hosts that are not exam boards', async () => {
    expect((await pdf('https://example.com/paper.pdf')).status).toBe(403)
  })

  it('refuses plain http, even from an exam board', async () => {
    expect((await pdf('http://filestore.aqa.org.uk/paper.pdf')).status).toBe(403)
  })

  it('leaves every other path to the static assets', async () => {
    const res = await get('/api/other')
    expect(await res.text()).toBe('asset')
    const [req] = env.ASSETS.fetch.mock.lastCall
    expect(new URL(req.url).pathname).toBe('/api/other')
  })
})
