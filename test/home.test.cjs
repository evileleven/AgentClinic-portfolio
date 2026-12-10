const assert = require('node:assert/strict')
const test = require('node:test')
const { app } = require('../dist/app.js')

test('GET / serves the AgentClinic home page', async () => {
  const response = await app.request('/')

  assert.equal(response.status, 200)
  assert.match(response.headers.get('content-type'), /^text\/html(?:;|$)/i)

  const html = await response.text()
  assert.match(html, /<html lang="en">/)
  assert.match(html, /<title>AgentClinic<\/title>/)
  assert.match(html, /<head>.*<link rel="stylesheet" href="\/style\.css"\s*\/?>.*<\/head>/s)
  assert.match(html, /<header>.*<\/header>\s*<main>.*<\/main>\s*<footer>.*<\/footer>/s)
  assert.deepEqual(
    Array.from(html.matchAll(/<h1\b[^>]*>(.*?)<\/h1>/gi), (match) => match[1]),
    ['AgentClinic is open for business']
  )
})

test('GET /style.css serves the linked stylesheet', async () => {
  const response = await app.request('/style.css')

  assert.equal(response.status, 200)
  assert.match(response.headers.get('content-type'), /^text\/css(?:;|$)/i)
  assert.match(await response.text(), /grid-template-rows/)
})
