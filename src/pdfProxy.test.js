import { describe, expect, it } from 'vitest'
import { onRequest } from '../functions/api/pdf.js'

// The Cloudflare route (functions/api/pdf.js) hands every request to the
// Netlify proxy (netlify/functions/pdf.mjs). These requests are refused
// before anything is fetched, so the tests need no network.
const call = (query) => onRequest({ request: new Request(`https://gradelab.test/api/pdf${query}`) })
const forUrl = (url) => call('?url=' + encodeURIComponent(url))

describe('Cloudflare /api/pdf route', () => {
  it('rejects a missing or malformed url', async () => {
    expect((await call('')).status).toBe(400)
    expect((await forUrl('not a url')).status).toBe(400)
  })

  it('refuses hosts that are not exam boards', async () => {
    expect((await forUrl('https://example.com/paper.pdf')).status).toBe(403)
  })

  it('refuses plain http, even from an exam board', async () => {
    expect((await forUrl('http://filestore.aqa.org.uk/paper.pdf')).status).toBe(403)
  })
})
