import { expect, test } from 'vitest'
import { app } from '../dist/app.js'

test('GET / serves the AgentClinic home page', async () => {
  const response = await app.request('/')

  expect(response.status).toBe(200)
  expect(response.headers.get('content-type')).toMatch(/^text\/html(?:;|$)/i)

  const html = await response.text()
  expect(html).toMatch(/<html lang="en">/)
  expect(html).toMatch(/<meta name="viewport" content="width=device-width, initial-scale=1"\s*\/?>/)
  expect(html).toMatch(/<title>AgentClinic<\/title>/)
  expect(html).toMatch(/<head>.*<link rel="stylesheet" href="\/style\.css"\s*\/?>.*<\/head>/s)
  expect(html).toMatch(/<header>.*<\/header>\s*<main>.*<\/main>\s*<footer>.*<\/footer>/s)

  const headings = Array.from(html.matchAll(/<h1\b[^>]*>(.*?)<\/h1>/gi), (match) => match[1])
  expect(headings).toEqual(['AgentClinic is open for business'])
})

test('GET /style.css serves the linked stylesheet', async () => {
  const response = await app.request('/style.css')

  expect(response.status).toBe(200)
  expect(response.headers.get('content-type')).toMatch(/^text\/css(?:;|$)/i)
  expect(await response.text()).toMatch(/grid-template-rows/)
})
