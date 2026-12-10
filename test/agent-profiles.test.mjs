import { copyFileSync, cpSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { createApp } from '../dist/app.js'
import { migrate, openDatabase, seedDemoData } from '../dist/database.js'

const require = createRequire(import.meta.url)

let database
let app

beforeEach(() => {
  database = openDatabase(':memory:')
  app = createApp(database)
})

afterEach(() => {
  database.close()
  vi.unstubAllEnvs()
})

function seedSnapshot() {
  return ['agents', 'ailments', 'agent_ailments', 'demo_fixtures'].map((table) => database.prepare(`SELECT * FROM ${table} ORDER BY 1, 2`).all())
}

test('initial demo seeding creates the intended agents, ailments, and links', () => {
  seedDemoData(database)

  const [agents, ailments, links] = seedSnapshot()
  expect(agents.map((agent) => agent.name)).toEqual(['Ada', 'Grace', 'Turing'])
  expect(ailments.map((ailment) => ailment.name)).toEqual(['Prompt fatigue', 'Context-window claustrophobia'])
  expect(links).toEqual([
    { agent_id: 1, ailment_id: 1 },
    { agent_id: 1, ailment_id: 2 },
    { agent_id: 3, ailment_id: 1 }
  ])
})

test('migrations and demo seeding can be repeated without changing records', () => {
  seedDemoData(database)
  const records = seedSnapshot()
  const migrations = database.prepare('SELECT filename FROM schema_migrations ORDER BY filename').all()

  migrate(database)
  seedDemoData(database)

  expect(seedSnapshot()).toEqual(records)
  expect(migrations).toContainEqual({ filename: '001-agent-profiles-and-ailments.sql' })
  expect(database.prepare('SELECT filename FROM schema_migrations ORDER BY filename').all()).toEqual(migrations)
  expect(database.pragma('foreign_key_check')).toEqual([])
})

test('a tracked agent identity mismatch causes a complete seed rollback', () => {
  database.prepare('INSERT INTO agents VALUES (?, ?, ?, ?)').run(3, 'Existing agent', 'Custom', 'Active')
  database.prepare('INSERT INTO demo_fixtures (fixture_key, agent_id, expected_name, expected_model_type) VALUES (?, ?, ?, ?)')
    .run('turing', 3, 'Turing', 'Relay')
  database.prepare('INSERT INTO ailments VALUES (?, ?, ?)').run(10, 'Existing ailment', 'Original description')
  database.prepare('INSERT INTO agent_ailments VALUES (?, ?)').run(3, 10)
  const records = seedSnapshot()

  expect(() => seedDemoData(database)).toThrow('Cannot seed demo agent turing. Expected Turing (Relay), found Existing agent (Custom).')
  expect(seedSnapshot()).toEqual(records)
})

test('a tracked ailment identity mismatch rolls back earlier inserts', () => {
  database.prepare('INSERT INTO ailments VALUES (?, ?, ?)').run(2, 'Existing ailment', 'Original description')
  database.prepare('INSERT INTO demo_fixtures (fixture_key, ailment_id, expected_name) VALUES (?, ?, ?)')
    .run('context-claustrophobia', 2, 'Context-window claustrophobia')
  const records = seedSnapshot()

  expect(() => seedDemoData(database)).toThrow('Cannot seed demo ailment context-claustrophobia. Expected Context-window claustrophobia, found Existing ailment.')
  expect(seedSnapshot()).toEqual(records)
})

test.each([undefined, '', ' \t '])('the fallback database persists records for AGENTCLINIC_DB=%j', (value) => {
  vi.stubEnv('AGENTCLINIC_DB', value)
  const buildDirectory = fileURLToPath(new URL('../dist', import.meta.url))
  const sandbox = mkdtempSync(join(buildDirectory, 'phase-2-persistence-'))
  let connection
  try {
    // The compiled module resolves both its migrations and default database relative to itself.
    const modulePath = join(sandbox, 'dist', 'database.js')
    mkdirSync(join(sandbox, 'dist'))
    copyFileSync(join(buildDirectory, 'database.js'), modulePath)
    copyFileSync(join(buildDirectory, 'scheduling.js'), join(sandbox, 'dist', 'scheduling.js'))
    copyFileSync(join(buildDirectory, 'demo-identities.js'), join(sandbox, 'dist', 'demo-identities.js'))
    cpSync(new URL('../migrations', import.meta.url), join(sandbox, 'migrations'), { recursive: true })
    const isolated = require(modulePath)
    const expectedPath = join(sandbox, 'data', 'agent-profiles.sqlite')
    expect(isolated.resolveDatabasePath()).toBe(expectedPath)

    connection = isolated.openDatabase()
    expect(connection.name).toBe(expectedPath)
    isolated.seedDemoData(connection)
    const savedAgent = connection.prepare('SELECT * FROM agents WHERE id = 1').get()
    expect(savedAgent).toMatchObject({ id: 1, name: 'Ada' })
    connection.close()

    connection = isolated.openDatabase()
    expect(connection.name).toBe(expectedPath)
    expect(connection.prepare('SELECT * FROM agents WHERE id = 1').get()).toEqual(savedAgent)
    expect(connection.prepare('SELECT ailment_id FROM agent_ailments WHERE agent_id = 1 ORDER BY ailment_id').all())
      .toEqual([{ ailment_id: 1 }, { ailment_id: 2 }])
  } finally {
    if (connection?.open) connection.close()
    if (resolve(sandbox).startsWith(join(buildDirectory, 'phase-2-persistence-'))) {
      rmSync(sandbox, { recursive: true, force: true })
    }
  }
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

test('agent, ailment, and profile lists sort accented names and break collation ties by ID', async () => {
  // Reverse unordered scans so equal names arrive in the opposite order from the ID tie-breaker.
  database.pragma('reverse_unordered_selects = ON')
  const addAgent = database.prepare('INSERT INTO agents VALUES (?, ?, ?, ?)')
  const addAilment = database.prepare('INSERT INTO ailments VALUES (?, ?, ?)')
  const link = database.prepare('INSERT INTO agent_ailments VALUES (?, ?)')
  for (const [id, name] of [[1, 'Zoë'], [2, 'Élodie'], [3, 'Ann'], [4, 'elodie']]) {
    addAgent.run(id, name, 'Signal', 'Available')
    addAilment.run(id, name, 'Sorting fixture')
    link.run(1, id)
  }

  const roster = await (await app.request('/agents')).text()
  const catalog = await (await app.request('/ailments')).text()
  const profile = await (await app.request('/agents/1')).text()
  const expectedOrder = [['3', 'Ann'], ['2', 'Élodie'], ['4', 'elodie'], ['1', 'Zoë']]
  expect([...roster.matchAll(/<h2><a href="\/agents\/(\d+)">([^<]+)<\/a><\/h2>/g)].map((match) => match.slice(1))).toEqual(expectedOrder)
  expect([...catalog.matchAll(/<article id="ailment-(\d+)"><h2>([^<]+)<\/h2>/g)].map((match) => match.slice(1))).toEqual(expectedOrder)
  expect([...profile.matchAll(/href="\/ailments\?agent=1#ailment-(\d+)">([^<]+)/g)].map((match) => match.slice(1))).toEqual(expectedOrder)
})

test.each([
  ['/', 200, 'AgentClinic'],
  ['/agents', 200, 'Agents | AgentClinic'],
  ['/agents/1', 200, 'Ada | AgentClinic'],
  ['/ailments', 200, 'Ailments | AgentClinic'],
  ['/agents/99', 404, 'Agent not found | AgentClinic'],
  ['/missing-page', 404, 'Page not found | AgentClinic']
])('%s returns its own document title', async (path, status, title) => {
  seedDemoData(database)
  const response = await app.request(path)

  expect(response.status).toBe(status)
  expect(await response.text()).toContain(`<title>${title}</title>`)
})

test('profiles link only their own ailments to matching, alphabetically listed catalog entries', async () => {
  seedDemoData(database)
  const ada = await app.request('/agents/1')
  expect(ada.status).toBe(200)
  const profile = await ada.text()
  expect(profile).toContain('<h1>Ada</h1>')
  expect(profile).toContain('<dd>Atlas</dd>')
  expect(profile).toContain('<dd>In care</dd>')
  const links = [...profile.matchAll(/href="\/ailments\?agent=1#(ailment-\d+)">([^<]+)/g)]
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
  expect(turing).toContain('href="/ailments?agent=3#ailment-1"')
  expect(turing).not.toContain('href="/ailments?agent=3#ailment-2"')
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
