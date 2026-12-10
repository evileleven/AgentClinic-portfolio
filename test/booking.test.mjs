import { once } from 'node:events'
import { mkdtempSync, rmSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Worker } from 'node:worker_threads'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { createApp } from '../dist/app.js'
import { openDatabase, seedDemoData } from '../dist/database.js'
import { availableSlots, bookAppointment } from '../dist/scheduling.js'

const firstChoice = { agentId: 1, ailmentId: 1, therapyId: 1 }
const day = 86400000
let database

beforeEach(() => {
  database = openDatabase(':memory:')
  seedDemoData(database)
})
afterEach(() => { database.close() })

function submit(app, fields) {
  return app.request('/appointments', { method: 'POST', body: new URLSearchParams(fields) })
}

test('booking from the profile leads to UTC availability and confirmation', async () => {
  const app = createApp(database)
  expect(await (await app.request('/agents/1')).text()).toContain('href="/agents/1/book"')
  expect(await (await app.request('/agents/1/book')).text()).toContain('/therapies?ailment=1&amp;agent=1')
  expect(await (await app.request('/therapies?ailment=1&agent=1')).text()).toContain('/agents/1/book?ailment=1&amp;therapy=1')
  const picker = await (await app.request('/agents/1/book?ailment=1&therapy=1')).text()
  expect(picker).toContain('Available appointment (UTC)')
  const slot = availableSlots(database, firstChoice)[0].id
  const booking = await submit(app, { agent: 1, ailment: 1, therapy: 1, slot })
  expect(booking.status).toBe(303)
  const confirmation = await (await app.request(booking.headers.get('location'))).text()
  for (const value of ['Booking confirmed', 'Ada', 'Guided prompt break', 'Dr. Morgan', 'UTC']) expect(confirmation).toContain(value)
})

test('the server rejects forged or stale mappings, invalid IDs, and mismatched slots', async () => {
  const app = createApp(database)
  const slot = availableSlots(database, firstChoice)[0].id
  const otherSlot = availableSlots(database, { agentId: 1, ailmentId: 2, therapyId: 2 })[0].id
  for (const fields of [
    { agent: 2, ailment: 1, therapy: 1, slot }, { agent: 1, ailment: 1, therapy: 2, slot: otherSlot },
    { agent: 1, ailment: 1, therapy: 1, slot: otherSlot }, { agent: 'bad', ailment: 1, therapy: 1, slot }
  ]) expect((await submit(app, fields)).status).toBe(400)

  database.prepare('DELETE FROM ailment_therapies WHERE ailment_id = 1 AND therapy_id = 1').run()
  expect((await submit(app, { agent: 1, ailment: 1, therapy: 1, slot })).status).toBe(400)
  expect(database.prepare('SELECT * FROM appointments').all()).toEqual([])
})

test('an unmapped ailment links back to the same agent and catalog browsing remains available without an agent', async () => {
  const app = createApp(database)
  expect((await app.request('/ailments?agent=999')).status).toBe(404)
  const directCatalog = await app.request('/ailments')
  expect(await directCatalog.text()).toContain('href="/therapies?ailment=1"')
  const directTherapies = await (await app.request('/therapies?ailment=1')).text()
  expect(directTherapies).toContain('Guided prompt break')
  expect(directTherapies).not.toContain('Choose Guided prompt break')
  database.prepare('DELETE FROM ailment_therapies WHERE ailment_id = 1').run()
  const empty = await (await app.request('/therapies?ailment=1&agent=1')).text()
  expect(empty).toContain('No therapies are available for this selection.')
  expect(empty).toContain('href="/agents/1/book">Choose another ailment')
})

test('agent and therapist overlaps are rejected, while adjacent slots work', () => {
  const [first, adjacent] = availableSlots(database, firstChoice)
  const otherChoice = { agentId: 1, ailmentId: 2, therapyId: 2 }
  const simultaneous = availableSlots(database, otherChoice)[0]
  const shifted = Number(database.prepare('INSERT INTO appointment_slots (therapist_id, therapy_id, starts_at, ends_at) VALUES (1, 2, ?, ?)')
    .run(first.starts_at + 900000, first.starts_at + 2700000).lastInsertRowid)
  database.prepare('INSERT INTO agent_ailments VALUES (3, 2)').run()
  const otherAgent = { agentId: 3, ailmentId: 2, therapyId: 2 }

  expect(bookAppointment(database, firstChoice, first.id).kind).toBe('confirmed')
  expect(bookAppointment(database, otherChoice, simultaneous.id).kind).toBe('unavailable')
  expect(bookAppointment(database, otherAgent, shifted).kind).toBe('unavailable')
  expect(bookAppointment(database, firstChoice, adjacent.id).kind).toBe('confirmed')
  expect(database.prepare('SELECT count(*) AS count FROM appointments').get().count).toBe(2)
})

test('expired slots fail and rolling seeds preserve confirmed and canceled appointments', async () => {
  const past = Date.now() - day
  const expired = Number(database.prepare('INSERT INTO appointment_slots (therapist_id, therapy_id, starts_at, ends_at) VALUES (1, 1, ?, ?)')
    .run(past, past + 1800000).lastInsertRowid)
  expect((await submit(createApp(database), { agent: 1, ailment: 1, therapy: 1, slot: expired })).status).toBe(409)

  const [first, second] = availableSlots(database, firstChoice)
  expect(bookAppointment(database, firstChoice, first.id).kind).toBe('confirmed')
  const canceled = bookAppointment(database, firstChoice, second.id)
  database.prepare("UPDATE appointments SET status = 'canceled' WHERE id = ?").run(canceled.id)
  const original = database.prepare('SELECT * FROM appointments ORDER BY id').all()
  const originalSlots = database.prepare('SELECT * FROM appointment_slots ORDER BY id').all()
  const later = Date.now() + 5 * day
  seedDemoData(database, later)
  const refreshed = database.prepare('SELECT * FROM appointment_slots ORDER BY id').all()
  seedDemoData(database, later)
  expect(database.prepare('SELECT * FROM appointment_slots ORDER BY id').all()).toEqual(refreshed)
  expect(refreshed.slice(0, originalSlots.length)).toEqual(originalSlots)
  expect(database.prepare('SELECT * FROM appointments ORDER BY id').all()).toEqual(original)
  expect(availableSlots(database, firstChoice, later)).toHaveLength(6)
})

async function expectOneConcurrentBooking(setup) {
  const root = fileURLToPath(new URL('../dist/', import.meta.url))
  const directory = mkdtempSync(join(root, 'booking-race-'))
  const filename = join(directory, 'race.sqlite')
  const shared = openDatabase(filename)
  const workers = []
  try {
    seedDemoData(shared)
    const requests = setup(shared)
    const gate = new SharedArrayBuffer(4)
    const attempt = ({ choice, slot }) => {
      const worker = new Worker(`
        const { parentPort, workerData } = require('node:worker_threads')
        const { openDatabase } = require(workerData.databasePath)
        const { bookAppointment } = require(workerData.schedulingPath)
        const db = openDatabase(workerData.filename)
        try {
          const gate = new Int32Array(workerData.gate)
          if (Atomics.add(gate, 0, 1) === 0) {
            if (Atomics.wait(gate, 0, 1, 5000) === 'timed-out') throw new Error('Booking peer did not start')
          } else Atomics.notify(gate, 0)
          parentPort.postMessage(bookAppointment(db, workerData.choice, workerData.slot).kind)
        } finally { db.close() }
      `, { eval: true, workerData: { databasePath: join(root, 'database.js'), schedulingPath: join(root, 'scheduling.js'), filename, slot, choice, gate } })
      workers.push(worker)
      return once(worker, 'message').then(([result]) => result)
    }

    const results = await Promise.all(requests.map(attempt))
    expect([...results].sort()).toEqual(['confirmed', 'unavailable'])
    const winner = requests[results.indexOf('confirmed')]
    expect(shared.prepare('SELECT agent_id, ailment_id, slot_id, status FROM appointments').all()).toEqual([{
      agent_id: winner.choice.agentId, ailment_id: winner.choice.ailmentId, slot_id: winner.slot, status: 'confirmed'
    }])
    expect(shared.pragma('foreign_key_check')).toEqual([])
  } finally {
    await Promise.all(workers.map((worker) => worker.terminate()))
    shared.close()
    if (resolve(directory).startsWith(join(root, 'booking-race-'))) rmSync(directory, { recursive: true, force: true })
  }
}

test('competing connections can confirm only one booking for a slot', async () => {
  await expectOneConcurrentBooking((shared) => {
    const slot = availableSlots(shared, firstChoice)[0].id
    return [{ choice: firstChoice, slot }, { choice: { ...firstChoice, agentId: 3 }, slot }]
  })
}, 10000)

test('competing connections reject overlapping slots for the same agent with different therapists', async () => {
  await expectOneConcurrentBooking((shared) => {
    const otherChoice = { agentId: 1, ailmentId: 2, therapyId: 2 }
    const first = availableSlots(shared, firstChoice)[0]
    const other = availableSlots(shared, otherChoice)[0]
    expect(other.starts_at).toBe(first.starts_at)
    expect(other.therapist).not.toBe(first.therapist)
    return [{ choice: firstChoice, slot: first.id }, { choice: otherChoice, slot: other.id }]
  })
}, 10000)

test('competing connections reject overlapping slots for one therapist with different agents', async () => {
  await expectOneConcurrentBooking((shared) => {
    const first = availableSlots(shared, firstChoice)[0]
    const otherChoice = { agentId: 3, ailmentId: 2, therapyId: 2 }
    shared.prepare('INSERT INTO agent_ailments VALUES (3, 2)').run()
    const therapistId = shared.prepare('SELECT therapist_id FROM appointment_slots WHERE id = ?').get(first.id).therapist_id
    const overlapping = Number(shared.prepare('INSERT INTO appointment_slots (therapist_id, therapy_id, starts_at, ends_at) VALUES (?, 2, ?, ?)')
      .run(therapistId, first.starts_at + 900000, first.starts_at + 2700000).lastInsertRowid)
    return [{ choice: firstChoice, slot: first.id }, { choice: otherChoice, slot: overlapping }]
  })
}, 10000)
