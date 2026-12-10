import { once } from 'node:events'
import { readFile } from 'node:fs/promises'
import { serve } from '@hono/node-server'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { app } from '../dist/app.js'

let server
let origin

beforeAll(async () => {
  server = serve({ fetch: app.fetch, hostname: '127.0.0.1', port: 0 })
  await once(server, 'listening')
  origin = `http://127.0.0.1:${server.address().port}`
})

afterAll(async () => {
  if (!server?.listening) return

  const closed = once(server, 'close')
  server.close()
  await closed
})

test('the home page links to the stylesheet served over HTTP', async () => {
  const page = await fetch(origin)
  expect(page.status).toBe(200)

  const html = await page.text()
  const stylesheetLink = html.match(/<link rel="stylesheet" href="([^"]+)"/)
  expect(stylesheetLink?.[1]).toBe('/style.css')

  const stylesheet = await fetch(new URL(stylesheetLink[1], origin))
  expect(stylesheet.status).toBe(200)
  expect(stylesheet.headers.get('content-type')).toMatch(/^text\/css(?:;|$)/i)
  const expectedCss = await readFile(new URL('../static/style.css', import.meta.url), 'utf8')
  expect(await stylesheet.text()).toBe(expectedCss)
})

test('an unknown URL returns HTTP 404', async () => {
  const response = await fetch(`${origin}/missing-page`)
  expect(response.status).toBe(404)
  await response.body?.cancel()
})
