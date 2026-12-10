import type { ClinicDatabase } from './database'

const resources = {
  agents: { column: 'agent_id', label: 'agent' },
  ailments: { column: 'ailment_id', label: 'ailment' },
  therapies: { column: 'therapy_id', label: 'therapy' },
  therapists: { column: 'therapist_id', label: 'therapist' }
} as const

type DemoResource = keyof typeof resources
type Identity = { name: string; model_type?: string | null }
type Fixture = { key: string } & Identity
type StoredFixture = { id: number; expected_name: string; expected_model_type: string | null }

export function ensureDemoFixture(database: ClinicDatabase, resource: DemoResource, fixture: Fixture, insert: () => number | bigint) {
  const { column, label } = resources[resource]
  const saved = database.prepare<[string], StoredFixture>(`SELECT ${column} AS id, expected_name, expected_model_type
    FROM demo_fixtures WHERE fixture_key = ?`).get(fixture.key)
  if (!saved) {
    const id = Number(insert())
    database.prepare(`INSERT INTO demo_fixtures (fixture_key, ${column}, expected_name, expected_model_type) VALUES (?, ?, ?, ?)`)
      .run(fixture.key, id, fixture.name, fixture.model_type ?? null)
    return id
  }

  const actual = database.prepare<[number | null], Identity>(`SELECT name, ${resource === 'agents' ? 'model_type' : 'NULL AS model_type'}
    FROM ${resource} WHERE id = ?`).get(saved.id)
  if (!actual || actual.name !== saved.expected_name || actual.model_type !== saved.expected_model_type) {
    const expected = saved.expected_model_type ? `${saved.expected_name} (${saved.expected_model_type})` : saved.expected_name
    const found = actual ? (actual.model_type ? `${actual.name} (${actual.model_type})` : actual.name) : 'no matching record'
    throw new Error(`Cannot seed demo ${label} ${fixture.key}. Expected ${expected}, found ${found}.`)
  }
  return saved.id
}

export function recordDemoIdentityEdit(database: ClinicDatabase, resource: DemoResource, id: number, previous: Identity, next: Identity) {
  const { column } = resources[resource]
  if (previous.name === next.name && previous.model_type === next.model_type) return
  database.prepare(`UPDATE demo_fixtures SET expected_name = ?, expected_model_type = ?
    WHERE ${column} = ? AND expected_name = ? AND expected_model_type IS ?`)
    .run(next.name, next.model_type ?? null, id, previous.name, previous.model_type ?? null)
}
