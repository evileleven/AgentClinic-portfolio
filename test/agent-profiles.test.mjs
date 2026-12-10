import { afterEach, beforeEach, expect, test } from 'vitest'
import { createApp } from '../dist/app.js'
import { migrate, openDatabase, seedDemoData } from '../dist/database.js'

let database
let app

beforeEach(() => {
  database = openDatabase(':memory:')
  app = createApp(database)
})

afterEach(() => { database.close() })

test('migrations and demo seeding can be repeated without changing records', () => {
  seedDemoData(database)
  const snapshot = () => ['agents', 'ailments', 'agent_ailments'].map((table) => database.prepare(`SELECT * FROM ${table}`).all())
  const records = snapshot()
  expect(records.map((rows) => rows.length)).toEqual([3, 2, 3])

  migrate(database)
  seedDemoData(database)

  expect(snapshot()).toEqual(records)
  expect(database.prepare('SELECT COUNT(*) AS count FROM schema_migrations').get().count).toBe(1)
  expect(database.pragma('foreign_key_check')).toEqual([])
})

test('SQLite rejects orphaned and duplicate associations', () => {
  seedDemoData(database)
  const add = database.prepare('INSERT INTO agent_ailments VALUES (?, ?)')
  expect(() => add.run(99, 1)).toThrow(/foreign key/i)
  expect(() => add.run(1, 99)).toThrow(/foreign key/i)
  expect(() => add.run(1, 1)).toThrow(/unique/i)
})

test('the roster lists profiles alphabetically with their model and status', async () => {
  seedDemoData(database)
  database.prepare('INSERT INTO agents VALUES (?, ?, ?, ?)').run(4, 'Abby', 'Signal', 'Available')
  const response = await app.request('/agents')
  expect(response.status).toBe(200)
  const html = await response.text()
  expect([...html.matchAll(/<h2><a href="\/agents\/\d+">([^<]+)<\/a><\/h2>/g)].map((match) => match[1]))
    .toEqual(['Abby', 'Ada', 'Grace', 'Turing'])
  expect(html).toContain('Atlas · In care')
  expect(html).toMatch(/<nav[^>]*>.*href="\/".*href="\/agents".*href="\/ailments".*<\/nav>/s)
})

test('profiles link only their own ailments to matching, alphabetically listed catalog entries', async () => {
  seedDemoData(database)
  const ada = await app.request('/agents/1')
  expect(ada.status).toBe(200)
  const profile = await ada.text()
  expect(profile).toContain('<h1>Ada</h1>')
  expect(profile).toContain('<dd>Atlas</dd>')
  expect(profile).toContain('<dd>In care</dd>')
  const links = [...profile.matchAll(/href="\/ailments#(ailment-\d+)">([^<]+)/g)]
  expect(links.map((match) => match.slice(1))).toEqual([
    ['ailment-2', 'Context-window claustrophobia'], ['ailment-1', 'Prompt fatigue']
  ])
  const catalogResponse = await app.request('/ailments')
  expect(catalogResponse.status).toBe(200)
  const catalog = await catalogResponse.text()
  expect([...catalog.matchAll(/<article id="([^"]+)"><h2>([^<]+)<\/h2>/g)].map((match) => match.slice(1)))
    .toEqual(links.map((match) => match.slice(1)))
  expect(catalog).toContain('Exhaustion after repeated instructions or revisions.')

  const turing = await (await app.request('/agents/3')).text()
  expect(turing).toContain('href="/ailments#ailment-1"')
  expect(turing).not.toContain('href="/ailments#ailment-2"')
  const grace = await (await app.request('/agents/2')).text()
  expect(grace).toContain('No ailments are linked to this agent.')
})

test('empty directories and invalid profile IDs are handled', async () => {
  expect(await (await app.request('/agents')).text()).toContain('No agent profiles are available.')
  expect(await (await app.request('/ailments')).text()).toContain('No ailments are available.')
  for (const id of ['0', '1e2', 'bad', '99', '9007199254740992']) {
    const response = await app.request(`/agents/${id}`)
    expect(response.status).toBe(404)
    expect(await response.text()).toContain('Agent not found')
  }
})
