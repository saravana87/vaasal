// Starts the server in site.ts. Amplify runs this file; HOST and PORT come
// from there. The other two files it needs are made by "npm run build".

import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { answer } from '../dist-server/site.js'

const shell = readFileSync(new URL('../dist-server/shell.html', import.meta.url), 'utf8')

createServer((request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { allow: 'GET, HEAD' })
    response.end()
    return
  }
  let reply
  try {
    reply = answer(shell, request.url ?? '/', request.headers.host)
  } catch (error) {
    // A kolam link must open even if its picture cannot be made: send the
    // plain page, and the app draws the kolam in the browser as always.
    console.error('Could not answer', request.url, error)
    reply = { status: 200, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }, body: shell }
  }
  response.writeHead(reply.status, { ...reply.headers, 'content-length': Buffer.byteLength(reply.body) })
  response.end(reply.body)
}).listen(Number(process.env.PORT ?? 3000), process.env.HOST ?? '127.0.0.1')
