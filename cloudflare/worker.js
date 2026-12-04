/* The Cloudflare Worker for Grade Lab (see wrangler.jsonc).

   Cloudflare serves the built app in dist as static assets. Only /api/*
   requests reach this script, and /api/pdf goes to the past-paper proxy.
   That proxy is the Netlify function, so both hosts share one proxy and
   one allow-list of exam board hosts. */
import proxy from '../netlify/functions/pdf.mjs'

export default {
  fetch(request, env) {
    if (new URL(request.url).pathname === '/api/pdf') return proxy(request)
    return env.ASSETS.fetch(request)
  },
}
