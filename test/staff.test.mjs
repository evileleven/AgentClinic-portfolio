import { afterEach, beforeEach, expect, test } from 'vitest'
import { createApp } from '../dist/app.js'
import { openDatabase, seedDemoData } from '../dist/database.js'
import { availableSlots, bookAppointment } from '../dist/scheduling.js'

let database
let app
beforeEach(() => {
  database = openDatabase(':memory:')
  seedDemoData(database)
  app = createApp(database)
})
afterEach(() => { database.close() })

function post(path, fields = {}) {
  return app.request(path, { method: 'POST', body: new URLSearchParams(fields) })
}

test('staff records created before seeding keep their ordinary IDs and remain unrelated to demo fixtures', async () => {
  const fresh = openDatabase(':memory:')
  const unseeded = createApp(fresh)
  try {
    for (const [resource, fields] of [
      ['agents', { name: 'Local agent', model_type: 'Local model', status: 'New' }],
      ['ailments', { name: 'Local ailment', description: 'Local details' }],
      ['therapies', { name: 'Local therapy', description: 'Local details' }]
    ]) {
      const response = await unseeded.request(`/staff/${resource}/new`, { method: 'POST', body: new URLSearchParams(fields) })
      expect(response.headers.get('location')).toBe(`/staff/${resource}/1`)
    }
    seedDemoData(fresh)
    const snapshot = () => ['agents', 'ailments', 'therapies', 'agent_ailments', 'ailment_therapies', 'appointment_slots', 'demo_fixtures']
      .map((table) => fresh.prepare(`SELECT * FROM ${table} ORDER BY 1, 2`).all())
    const original = snapshot()
    const [agents, ailments, therapies, agentAilments, mapping, slots, fixtures] = original
    expect(agents.map((record) => record.name)).toEqual(['Local agent', 'Ada', 'Grace', 'Turing'])
    expect(ailments[0].name).toBe('Local ailment')
    expect(therapies[0].name).toBe('Local therapy')
    expect(agentAilments).toContainEqual({ agent_id: 2, ailment_id: 2 })
    expect(agentAilments.every((row) => row.agent_id !== 1 && row.ailment_id !== 1)).toBe(true)
    expect(mapping).toEqual([{ ailment_id: 2, therapy_id: 2 }, { ailment_id: 3, therapy_id: 3 }])
    expect(slots.every((slot) => slot.therapy_id !== 1)).toBe(true)
    expect(fixtures.find((fixture) => fixture.fixture_key === 'ada').agent_id).toBe(2)
    seedDemoData(fresh)
    expect(snapshot()).toEqual(original)
  } finally {
    fresh.close()
  }
})

test.each([
  ['agents', { name: 'Demo agent', model_type: 'Model X', status: 'Ready' }],
  ['ailments', { name: 'Demo ailment', description: 'Initial description', therapy: '1' }],
  ['therapies', { name: 'Demo therapy', description: 'Initial description' }]
])('staff can create, view, and edit %s', async (resource, fields) => {
  const base = `/staff/${resource}`
  expect((await app.request(`${base}/new`)).status).toBe(200)
  const created = await post(`${base}/new`, fields)
  expect(created.status).toBe(303)
  const detail = created.headers.get('location')
  expect(await (await app.request(detail)).text()).toContain(fields.name)
  expect(await (await app.request(base)).text()).toContain(detail)
  expect((await app.request(`${detail}/edit`)).status).toBe(200)
  expect((await post(`${detail}/edit`, { ...fields, name: 'Edited record' })).status).toBe(303)
  expect(await (await app.request(detail)).text()).toContain('Edited record')
})

test('staff can update ailment mappings and errors leave the prior record and links intact', async () => {
  const editable = await (await app.request('/staff/ailments/1/edit')).text()
  expect(editable).toContain('Recommended therapies')
  const fields = { name: 'Updated prompt fatigue', description: 'Updated details' }
  expect((await post('/staff/ailments/1/edit', { ...fields, therapy: '999' })).status).toBe(400)
  expect(database.prepare('SELECT name FROM ailments WHERE id = 1').get().name).toBe('Prompt fatigue')
  expect(database.prepare('SELECT therapy_id FROM ailment_therapies WHERE ailment_id = 1').all()).toEqual([{ therapy_id: 1 }])
  expect((await post('/staff/ailments/1/edit', { ...fields, therapy: '2' })).status).toBe(303)
  const catalog = await (await app.request('/therapies?ailment=1')).text()
  expect(catalog).toContain('Context reset')
  expect(catalog).not.toContain('Guided prompt break')
  expect((await post('/staff/agents/1/edit', { name: ' ', model_type: 'Test', status: 'Ready' })).status).toBe(400)
  expect(database.prepare('SELECT name FROM agents WHERE id = 1').get().name).toBe('Ada')
})

test.each([
  ['agents/1', { name: ' ', model_type: 'Preserved model', status: 'Ready' }, 'name', 'Name is required.', 'Preserved model'],
  ['ailments/1', { name: 'Preserved ailment', description: 'Valid description', therapy: '999' }, 'therapy', 'Select only available therapies.', 'Preserved ailment'],
  ['therapies/1', { name: 'Preserved therapy', description: 'x'.repeat(1001) }, 'description', 'Description must be 1000 characters or fewer.', 'Preserved therapy']
])('invalid staff submission for %s redisplays accessible field errors and valid values', async (resource, fields, field, message, retainedValue) => {
  const response = await post(`/staff/${resource}/edit`, fields)
  expect(response.status).toBe(400)
  const html = await response.text()
  expect(html).toMatch(new RegExp(`name="${field}"[^>]*aria-invalid="true"[^>]*aria-describedby="${field}-error"`))
  expect(html).toContain(`<small id="${field}-error">${message}</small>`)
  expect(html).toContain(`value="${retainedValue}"`)
  expect(html).not.toMatch(/SQLITE|FOREIGN KEY constraint/i)
})

test('rerunning the seed preserves verified staff edits and appointment history', async () => {
  const choice = { agentId: 1, ailmentId: 1, therapyId: 1 }
  bookAppointment(database, choice, availableSlots(database, choice)[0].id)
  const appointments = database.prepare('SELECT * FROM appointments').all()
  for (const [url, fields] of [
    ['/staff/agents/1/edit', { name: 'Ada Demo', model_type: 'Updated model', status: 'Ready' }],
    ['/staff/ailments/1/edit', { name: 'Renamed ailment', description: 'Updated description', therapy: '2' }],
    ['/staff/therapies/1/edit', { name: 'Renamed therapy', description: 'Updated details' }]
  ]) expect((await post(url, fields)).status).toBe(303)

  seedDemoData(database, Date.now() + 5 * 86400000)
  expect(database.prepare('SELECT name FROM agents WHERE id = 1').get().name).toBe('Ada Demo')
  expect(database.prepare('SELECT name FROM ailments WHERE id = 1').get().name).toBe('Renamed ailment')
  expect(database.prepare('SELECT name FROM therapies WHERE id = 1').get().name).toBe('Renamed therapy')
  expect(database.prepare('SELECT therapy_id FROM ailment_therapies WHERE ailment_id = 1').all()).toEqual([{ therapy_id: 2 }])
  expect(database.prepare('SELECT * FROM appointments').all()).toEqual(appointments)
})

test('the dashboard counts bookings, and staff cancellation releases availability', async () => {
  const choice = { agentId: 1, ailmentId: 1, therapyId: 1 }
  const slot = availableSlots(database, choice)[0]
  const booking = bookAppointment(database, choice, slot.id)
  const dashboard = await (await app.request('/dashboard')).text()
  expect(dashboard).toContain('<dt>Agents</dt><dd>3</dd>')
  expect(dashboard).toContain('<dt>Open appointments</dt><dd>1</dd>')
  expect(dashboard).toContain('<dt>Ailments in flight</dt><dd>2</dd>')
  expect(dashboard).toContain('does not provide authentication or access control')
  expect(dashboard).toContain(`/staff/appointments/${booking.id}`)
  const details = await (await app.request(`/staff/appointments/${booking.id}`)).text()
  expect(details).toContain('UTC')
  expect(details).toContain('Cancel appointment')
  expect((await post(`/staff/appointments/${booking.id}/cancel`)).status).toBe(303)
  expect((await post('/staff/appointments/999/cancel')).status).toBe(404)
  expect(await (await app.request('/staff/appointments')).text()).toContain('canceled')
  expect(await (await app.request('/dashboard')).text()).toContain('<dt>Open appointments</dt><dd>0</dd>')
  expect(availableSlots(database, choice)).toContainEqual(slot)
  expect(bookAppointment(database, choice, slot.id).kind).toBe('confirmed')
})
