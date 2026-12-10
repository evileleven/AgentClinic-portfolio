import { readFileSync } from 'node:fs'
import Database from 'better-sqlite3'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { createApp } from '../dist/app.js'
import { migrate, openDatabase, seedDemoData } from '../dist/database.js'

let database
beforeEach(() => { database = openDatabase(':memory:') })
afterEach(() => { database.close() })

test('upgrading Phase 2 preserves populated agents, ailments, and associations', () => {
  const legacy = new Database(':memory:')
  try {
    legacy.pragma('foreign_keys = ON')
    legacy.exec(readFileSync(new URL('../migrations/001-agent-profiles-and-ailments.sql', import.meta.url), 'utf8'))
    legacy.exec(`CREATE TABLE schema_migrations (filename TEXT PRIMARY KEY);
      INSERT INTO schema_migrations VALUES ('001-agent-profiles-and-ailments.sql');
      INSERT INTO agents VALUES (40, 'Existing agent', 'Local', 'Available');
      INSERT INTO ailments VALUES (40, 'Existing ailment', 'Keep this');
      INSERT INTO agent_ailments VALUES (40, 40);`)

    migrate(legacy)
    expect(legacy.prepare('SELECT name FROM agents WHERE id = 40').get()).toEqual({ name: 'Existing agent' })
    expect(legacy.prepare('SELECT * FROM agent_ailments').all()).toEqual([{ agent_id: 40, ailment_id: 40 }])
    expect(legacy.prepare('SELECT count(*) AS count FROM therapies').get().count).toBe(0)
    expect(legacy.pragma('foreign_key_check')).toEqual([])
  } finally {
    legacy.close()
  }
})

test.each([false, true])('stable fixture migration preserves an existing seed and history (MVP=%j)', (mvp) => {
  const legacy = new Database(':memory:')
  try {
    legacy.pragma('foreign_keys = ON')
    legacy.exec('CREATE TABLE schema_migrations (filename TEXT PRIMARY KEY)')
    const files = ['001-agent-profiles-and-ailments.sql', '002-therapies.sql', '003-appointment-booking.sql', '004-demo-identity-edits.sql']
    for (const filename of mvp ? files : files.slice(0, 1)) {
      legacy.exec(readFileSync(new URL(`../migrations/${filename}`, import.meta.url), 'utf8'))
      legacy.prepare('INSERT INTO schema_migrations VALUES (?)').run(filename)
    }
    legacy.exec(`INSERT INTO agents VALUES (1, 'Ada', 'Atlas', 'In care'), (2, 'Grace', 'Compass', 'Available'), (3, 'Turing', 'Relay', 'Resting');
      INSERT INTO ailments VALUES (1, 'Prompt fatigue', 'Existing details'), (2, 'Context-window claustrophobia', 'Existing details');
      INSERT INTO agent_ailments VALUES (1, 1), (1, 2), (3, 1);`)
    if (mvp) legacy.exec(`
      INSERT INTO therapies VALUES (1, 'Edited demo therapy', 'Preserve this'), (2, 'Context reset', 'Preserve this');
      INSERT INTO demo_identity_edits VALUES ('therapies', 1, 'Edited demo therapy', NULL);
      INSERT INTO demo_seed_steps VALUES ('therapy-mappings');
      INSERT INTO ailment_therapies VALUES (1, 1), (2, 2);
      INSERT INTO therapists VALUES (1, 'Dr. Morgan'), (2, 'Dr. Rivera');
      INSERT INTO appointment_slots VALUES (1, 1, 1, 1000000, 2800000);
      INSERT INTO appointments VALUES (1, 1, 1, 1, 'confirmed');`)

    migrate(legacy)
    seedDemoData(legacy)
    expect(legacy.prepare('SELECT agent_id FROM demo_fixtures WHERE fixture_key = ?').get('ada')).toEqual({ agent_id: 1 })
    expect(legacy.prepare('SELECT COUNT(*) AS n FROM agents').get().n).toBe(3)
    expect(legacy.prepare('SELECT name FROM therapies WHERE id = 1').get().name).toBe(mvp ? 'Edited demo therapy' : 'Guided prompt break')
    expect(legacy.prepare('SELECT * FROM appointments').all()).toEqual(mvp
      ? [{ id: 1, agent_id: 1, ailment_id: 1, slot_id: 1, status: 'confirmed' }] : [])
    expect(legacy.pragma('foreign_key_check')).toEqual([])
  } finally {
    legacy.close()
  }
})

test('therapy seeding is repeatable, verifies identities, and preserves edited mappings', () => {
  seedDemoData(database)
  seedDemoData(database)
  const links = database.prepare('SELECT * FROM ailment_therapies ORDER BY ailment_id').all()
  expect(links).toEqual([{ ailment_id: 1, therapy_id: 1 }, { ailment_id: 2, therapy_id: 2 }])
  expect(() => database.prepare('INSERT INTO ailment_therapies VALUES (1, 1)').run()).toThrow(/unique/i)
  expect(() => database.prepare('INSERT INTO ailment_therapies VALUES (1, 99)').run()).toThrow(/foreign key/i)

  database.prepare('DELETE FROM ailment_therapies WHERE ailment_id = 1').run()
  seedDemoData(database)
  expect(database.prepare('SELECT * FROM ailment_therapies').all()).toEqual([links[1]])
  database.prepare("UPDATE therapies SET name = 'Different therapy' WHERE id = 2").run()
  expect(() => seedDemoData(database)).toThrow('Cannot seed demo therapy context-reset')
})

test('catalog links filter therapies and distinguish empty and invalid ailments', async () => {
  seedDemoData(database)
  database.prepare("INSERT INTO ailments VALUES (3, 'Unmapped ailment', 'No recommendation')").run()
  const app = createApp(database)
  expect(await (await app.request('/ailments')).text()).toContain('href="/therapies?ailment=1"')
  const all = await (await app.request('/therapies')).text()
  expect(all).toContain('Guided prompt break')
  expect(all).toContain('Context reset')
  const filtered = await (await app.request('/therapies?ailment=1')).text()
  expect(filtered).toContain('Guided prompt break')
  expect(filtered).not.toContain('Context reset')
  expect(await (await app.request('/therapies?ailment=3')).text()).toContain('No therapies are available')
  expect((await app.request('/therapies?ailment=999')).status).toBe(404)
})
