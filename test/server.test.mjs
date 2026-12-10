import { once } from 'node:events'
import { readFile } from 'node:fs/promises'
import { serve } from '@hono/node-server'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { createApp } from '../dist/app.js'
import { openDatabase, seedDemoData } from '../dist/database.js'

let server
let origin
let database
const requestLog = []

beforeAll(async () => {
  database = openDatabase(':memory:')
  seedDemoData(database)
  const app = createApp(database, (entry) => requestLog.push(entry))
  server = serve({ fetch: app.fetch, hostname: '127.0.0.1', port: 0 })
  await once(server, 'listening')
  origin = `http://127.0.0.1:${server.address().port}`
})

afterAll(async () => {
  if (server?.listening) {
    const closed = once(server, 'close')
    server.close()
    await closed
  }
  database?.close()
})

test('the home page links to the stylesheet served over HTTP', async () => {
  const page = await fetch(origin)
  expect(page.status).toBe(200)

  const html = await page.text()
  const stylesheetLinks = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map((match) => match[1])
  expect(stylesheetLinks).toEqual(['/pico.css', '/style.css'])

  const pico = await fetch(new URL(stylesheetLinks[0], origin))
  expect(pico.status).toBe(200)
  expect(pico.headers.get('content-type')).toMatch(/^text\/css(?:;|$)/i)
  expect(await pico.text()).toContain('--pico-')

  const stylesheet = await fetch(new URL(stylesheetLinks[1], origin))
  expect(stylesheet.status).toBe(200)
  expect(stylesheet.headers.get('content-type')).toMatch(/^text\/css(?:;|$)/i)
  const expectedCss = await readFile(new URL('../static/style.css', import.meta.url), 'utf8')
  expect(await stylesheet.text()).toBe(expectedCss)
})

test('an unknown URL returns HTTP 404', async () => {
  const response = await fetch(`${origin}/missing-page`)
  expect(response.status).toBe(404)
  const html = await response.text()
  expect(html).toContain('<title>Page not found | AgentClinic</title>')
  expect(html).toContain('href="/style.css"')
})

test.each(['direct booking', 'ailment navigation'])('the live HTTP demo books through %s and cancels from staff', async (journey) => {
  const follow = async (path) => {
    const response = await fetch(new URL(path, origin))
    expect(response.status).toBe(200)
    return response.text()
  }
  const profile = await follow('/agents/1')
  let therapyLink
  if (journey === 'direct booking') {
    const bookingLink = profile.match(/href="([^"]+)">Book an appointment/)?.[1]
    expect(bookingLink).toBe('/agents/1/book')
    const ailments = await follow(bookingLink)
    therapyLink = ailments.match(/href="([^"]+)">Prompt fatigue/)?.[1]?.replaceAll('&amp;', '&')
  } else {
    const ailmentLink = profile.match(/href="([^"]+)">Prompt fatigue/)?.[1]
    expect(ailmentLink).toBe('/ailments?agent=1#ailment-1')
    const ailments = await follow(ailmentLink)
    therapyLink = ailments.match(/href="([^"]+)">Find therapies for Prompt fatigue/)?.[1]?.replaceAll('&amp;', '&')
  }
  expect(therapyLink).toBe('/therapies?ailment=1&agent=1')
  const catalog = await follow(therapyLink)
  const slotLink = catalog.match(/href="([^"]+)">Choose Guided prompt break/)?.[1]?.replaceAll('&amp;', '&')
  expect(slotLink).toBe('/agents/1/book?ailment=1&therapy=1')
  const picker = await follow(slotLink)
  const slot = picker.match(/<option value="(\d+)">/)?.[1]
  expect(slot).toBeDefined()

  const booked = await fetch(`${origin}/appointments`, {
    method: 'POST', body: new URLSearchParams({ agent: '1', ailment: '1', therapy: '1', slot }), redirect: 'manual'
  })
  expect(booked.status).toBe(303)
  const confirmationLink = booked.headers.get('location')
  const confirmation = await follow(confirmationLink)
  const id = confirmationLink.match(/\/appointments\/(\d+)\/confirmation/)?.[1]
  const staffLink = `/staff/appointments/${id}`
  const details = await follow(staffLink)
  const utcTime = confirmation.match(/<dd>([^<]+ UTC)<\/dd>/)?.[1]
  expect(utcTime).toBeDefined()
  for (const value of ['Ada', 'Guided prompt break', 'Dr. Morgan', utcTime]) {
    expect(confirmation).toContain(value)
    expect(details).toContain(value)
  }
  expect(await follow('/dashboard')).toContain(`href="${staffLink}"`)
  expect(details).toContain('<dd>confirmed</dd>')
  expect(await follow(slotLink)).not.toContain(`<option value="${slot}">`)

  const canceled = await fetch(`${origin}${staffLink}/cancel`, { method: 'POST', redirect: 'manual' })
  expect(canceled.status).toBe(303)
  expect(await follow(staffLink)).toContain('<dd>canceled</dd>')
  expect(await follow(slotLink)).toContain(`<option value="${slot}">`)
})

test('invalid payloads and shared 500 responses do not leak request or database details', async () => {
  const invalid = await fetch(`${origin}/appointments?sample=private-value`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sample: 'private-form-value' })
  })
  expect(invalid.status).toBe(400)
  expect(await invalid.text()).not.toContain('private-form-value')
  expect(requestLog).toContain('POST 400')
  expect(requestLog.join('\n')).not.toMatch(/private-value|private-form-value/)

  const broken = openDatabase(':memory:')
  const errors = []
  const app = createApp(broken, (entry) => errors.push(entry))
  broken.close()
  const response = await app.request('/agents')
  expect(response.status).toBe(500)
  const html = await response.text()
  expect(html).toContain('<title>Something went wrong | AgentClinic</title>')
  expect(html).toContain('href="/style.css"')
  expect(html).not.toMatch(/sqlite|connection is not open/i)
  expect(errors).toEqual(['GET 500'])
})
