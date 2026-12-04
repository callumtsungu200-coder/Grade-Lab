/* Cloudflare Pages runs the files in /functions as server routes, so this
   file serves /api/pdf when Grade Lab is hosted there. It reuses the Netlify
   function, so the past-paper proxy behaves the same on both hosts: same
   allow-listed exam board hosts, same headers. */
import proxy from '../../netlify/functions/pdf.mjs'

export const onRequest = ({ request }) => proxy(request)
