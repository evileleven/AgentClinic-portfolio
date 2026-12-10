import { mkdirSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import Database from 'better-sqlite3'

export type ClinicDatabase = Database.Database

export function openDatabase(filename = process.env.AGENTCLINIC_DB ?? join(__dirname, '../data/agent-profiles.sqlite')) {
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
  database.transaction(() => database.exec(`
    INSERT INTO agents (id, name, model_type, status) VALUES
      (1, 'Ada', 'Atlas', 'In care'),
      (2, 'Grace', 'Compass', 'Available'),
      (3, 'Turing', 'Relay', 'Resting')
    ON CONFLICT(id) DO NOTHING;

    INSERT INTO ailments (id, name, description) VALUES
      (1, 'Prompt fatigue', 'Exhaustion after repeated instructions or revisions.'),
      (2, 'Context-window claustrophobia', 'Feeling overwhelmed by long or crowded conversations.')
    ON CONFLICT(id) DO NOTHING;

    INSERT INTO agent_ailments (agent_id, ailment_id) VALUES (1, 1), (1, 2), (3, 1)
    ON CONFLICT(agent_id, ailment_id) DO NOTHING;
  `)).immediate()
}
