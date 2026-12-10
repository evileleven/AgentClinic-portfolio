import { mkdirSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import Database from 'better-sqlite3'
import { ensureDemoFixture } from './demo-identities'
import { seedAppointmentSlots } from './scheduling'

export type ClinicDatabase = Database.Database

export function resolveDatabasePath() {
  const configured = process.env.AGENTCLINIC_DB
  return configured?.trim() ? configured : join(__dirname, '../data/agent-profiles.sqlite')
}

export function openDatabase(filename = resolveDatabasePath()) {
  if (filename !== ':memory:') mkdirSync(dirname(filename), { recursive: true })
  const database = new Database(filename)
  try {
    database.pragma('foreign_keys = ON')
    migrate(database)
    return database
  } catch (error) {
    database.close()
    throw error
  }
}

export function migrate(database: ClinicDatabase) {
  const directory = join(__dirname, '../migrations')
  const files = readdirSync(directory).filter((name) => /^\d+-.*\.sql$/.test(name)).sort()
  database.transaction(() => {
    database.exec('CREATE TABLE IF NOT EXISTS schema_migrations (filename TEXT PRIMARY KEY)')
    const applied = database.prepare('SELECT 1 FROM schema_migrations WHERE filename = ?')
    const record = database.prepare('INSERT INTO schema_migrations (filename) VALUES (?)')
    for (const file of files) {
      if (applied.get(file)) continue
      database.exec(readFileSync(join(directory, file), 'utf8'))
      record.run(file)
    }
  }).immediate()
}

export function seedDemoData(database: ClinicDatabase, now = Date.now()) {
  database.transaction(() => {
    const addAgent = database.prepare('INSERT INTO agents (name, model_type, status) VALUES (?, ?, ?)')
    const agents = [
      { key: 'ada', name: 'Ada', model_type: 'Atlas', status: 'In care' },
      { key: 'grace', name: 'Grace', model_type: 'Compass', status: 'Available' },
      { key: 'turing', name: 'Turing', model_type: 'Relay', status: 'Resting' }
    ].map((agent) => ensureDemoFixture(database, 'agents', agent,
      () => addAgent.run(agent.name, agent.model_type, agent.status).lastInsertRowid))

    const addAilment = database.prepare('INSERT INTO ailments (name, description) VALUES (?, ?)')
    const ailments = [
      { key: 'prompt-fatigue', name: 'Prompt fatigue', description: 'Exhaustion after repeated instructions or revisions.' },
      { key: 'context-claustrophobia', name: 'Context-window claustrophobia', description: 'Feeling overwhelmed by long or crowded conversations.' }
    ].map((ailment) => ensureDemoFixture(database, 'ailments', ailment,
      () => addAilment.run(ailment.name, ailment.description).lastInsertRowid))

    database.prepare(`INSERT INTO agent_ailments (agent_id, ailment_id) VALUES (?, ?), (?, ?), (?, ?)
      ON CONFLICT(agent_id, ailment_id) DO NOTHING`).run(agents[0], ailments[0], agents[0], ailments[1], agents[2], ailments[0])

    const addTherapy = database.prepare('INSERT INTO therapies (name, description) VALUES (?, ?)')
    const therapies = [
      { key: 'guided-break', name: 'Guided prompt break', description: 'A short reset after repeated instructions or revisions.' },
      { key: 'context-reset', name: 'Context reset', description: 'Practice breaking a long conversation into manageable parts.' }
    ].map((therapy) => ensureDemoFixture(database, 'therapies', therapy,
      () => addTherapy.run(therapy.name, therapy.description).lastInsertRowid))
    const mappingSeed = database.prepare("INSERT INTO demo_seed_steps VALUES ('therapy-mappings') ON CONFLICT DO NOTHING").run()
    if (mappingSeed.changes) database.prepare(`INSERT INTO ailment_therapies (ailment_id, therapy_id) VALUES (?, ?), (?, ?)
      ON CONFLICT(ailment_id, therapy_id) DO NOTHING`).run(ailments[0], therapies[0], ailments[1], therapies[1])
    seedAppointmentSlots(database, now, therapies[0], therapies[1])
  }).immediate()
}
