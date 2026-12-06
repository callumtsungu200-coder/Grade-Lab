/* The Cloudflare Worker for Grade Lab (see wrangler.jsonc).

   Cloudflare serves the built app in dist as static assets. Only /api/*
   requests reach this script, and there is no API any more: /api/pdf used to
   fetch exam board papers through Grade Lab, which the boards do not allow,
   so it now answers 410 Gone. Past papers are plain links to the boards' own
   sites. Anything else is handed to the static assets. */
export default {
  fetch(request, env) {
    if (new URL(request.url).pathname === '/api/pdf') {
      return new Response("Past papers now open on the exam board's own site.", {
        status: 410,
        headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
      })
    }
    return env.ASSETS.fetch(request)
  },
}
