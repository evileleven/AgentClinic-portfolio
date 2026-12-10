import { mkdirSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import Database from 'better-sqlite3'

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

export function seedDemoData(database: ClinicDatabase) {
  const agents = [
    { id: 1, name: 'Ada', model: 'Atlas', status: 'In care' },
    { id: 2, name: 'Grace', model: 'Compass', status: 'Available' },
    { id: 3, name: 'Turing', model: 'Relay', status: 'Resting' }
  ]
  const ailments = [
    { id: 1, name: 'Prompt fatigue', description: 'Exhaustion after repeated instructions or revisions.' },
    { id: 2, name: 'Context-window claustrophobia', description: 'Feeling overwhelmed by long or crowded conversations.' }
  ]

  database.transaction(() => {
    const findAgent = database.prepare<[number], { name: string; model_type: string }>('SELECT name, model_type FROM agents WHERE id = ?')
    const addAgent = database.prepare('INSERT INTO agents (id, name, model_type, status) VALUES (?, ?, ?, ?)')
    for (const agent of agents) {
      const existing = findAgent.get(agent.id)
      if (!existing) {
        addAgent.run(agent.id, agent.name, agent.model, agent.status)
      } else if (existing.name !== agent.name || existing.model_type !== agent.model) {
        throw new Error(`Cannot seed demo agent ID ${agent.id}. Expected ${agent.name} (${agent.model}), found ${existing.name} (${existing.model_type}).`)
      }
    }

    const findAilment = database.prepare<[number], { name: string }>('SELECT name FROM ailments WHERE id = ?')
    const addAilment = database.prepare('INSERT INTO ailments (id, name, description) VALUES (?, ?, ?)')
    for (const ailment of ailments) {
      const existing = findAilment.get(ailment.id)
      if (!existing) {
        addAilment.run(ailment.id, ailment.name, ailment.description)
      } else if (existing.name !== ailment.name) {
        throw new Error(`Cannot seed demo ailment ID ${ailment.id}. Expected ${ailment.name}, found ${existing.name}.`)
      }
    }

    database.exec(`INSERT INTO agent_ailments (agent_id, ailment_id) VALUES (1, 1), (1, 2), (3, 1)
      ON CONFLICT(agent_id, ailment_id) DO NOTHING`)
  }).immediate()
}
