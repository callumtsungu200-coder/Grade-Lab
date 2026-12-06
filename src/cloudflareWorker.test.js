import { describe, expect, it, vi } from 'vitest'
import worker from '../cloudflare/worker.js'

// cloudflare/worker.js no longer fetches exam board papers: /api/pdf answers
// 410 Gone whatever it is asked for, and every other request goes to the
// static assets.
const env = { ASSETS: { fetch: vi.fn(async () => new Response('asset')) } }
const get = (path) => worker.fetch(new Request(`https://gradelab.test${path}`), env)

describe('Cloudflare Worker', () => {
  it('no longer serves exam board papers', async () => {
    for (const path of ['/api/pdf', '/api/pdf?url=' + encodeURIComponent('https://filestore.aqa.org.uk/paper.pdf')]) {
      const res = await get(path)
      expect(res.status).toBe(410)
      expect(res.headers.get('Content-Type')).not.toContain('pdf')
    }
    expect(env.ASSETS.fetch).not.toHaveBeenCalled()
  })

  it('leaves every other path to the static assets', async () => {
    const res = await get('/api/other')
    expect(await res.text()).toBe('asset')
    const [req] = env.ASSETS.fetch.mock.lastCall
    expect(new URL(req.url).pathname).toBe('/api/other')
  })
})
