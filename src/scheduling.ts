import type { ClinicDatabase } from './database'
import { ensureDemoFixture } from './demo-identities'

const dayMilliseconds = 86400000
const slotMilliseconds = 1800000
const clinicClock = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' })

export function appointmentTime(timestamp: number) {
  return `${clinicClock.format(timestamp)} UTC`
}

export function seedAppointmentSlots(database: ClinicDatabase, now: number, guidedBreakId: number, contextResetId: number) {
  const addTherapist = database.prepare('INSERT INTO therapists (name) VALUES (?)')
  const [morganId, riveraId] = [{ key: 'morgan', name: 'Dr. Morgan' }, { key: 'rivera', name: 'Dr. Rivera' }]
    .map((therapist) => ensureDemoFixture(database, 'therapists', therapist, () => addTherapist.run(therapist.name).lastInsertRowid))

  const tomorrow = (Math.floor(now / dayMilliseconds) + 1) * dayMilliseconds
  const addSlot = database.prepare(`INSERT INTO appointment_slots (therapist_id, therapy_id, starts_at, ends_at)
    VALUES (?, ?, ?, ?) ON CONFLICT(therapist_id, starts_at) DO NOTHING`)
  for (let day = 0; day < 3; day++) {
    const morning = tomorrow + day * dayMilliseconds + 10 * 3600000
    addSlot.run(morganId, guidedBreakId, morning, morning + slotMilliseconds)
    addSlot.run(morganId, guidedBreakId, morning + slotMilliseconds, morning + 2 * slotMilliseconds)
    addSlot.run(riveraId, contextResetId, morning, morning + slotMilliseconds)
  }
}

export type BookingChoice = { agentId: number; ailmentId: number; therapyId: number }
type Slot = { id: number; starts_at: number; therapist: string }
export type Appointment = { id: number; agent: string; therapy: string; therapist: string; starts_at: number; status: 'confirmed' | 'canceled' }

export function bookingContext(database: ClinicDatabase, choice: BookingChoice) {
  return database.prepare<[number, number, number], { agent: string; ailment: string; therapy: string }>(`
    SELECT a.name AS agent, i.name AS ailment, t.name AS therapy
    FROM agent_ailments aa JOIN agents a ON a.id = aa.agent_id JOIN ailments i ON i.id = aa.ailment_id
    JOIN ailment_therapies it ON it.ailment_id = i.id JOIN therapies t ON t.id = it.therapy_id
    WHERE a.id = ? AND i.id = ? AND t.id = ?`).get(choice.agentId, choice.ailmentId, choice.therapyId)
}

export function availableSlots(database: ClinicDatabase, choice: BookingChoice, now = Date.now()) {
  return database.prepare<[number, number, number], Slot>(`
    SELECT s.id, s.starts_at, p.name AS therapist
    FROM appointment_slots s JOIN therapists p ON p.id = s.therapist_id
    WHERE s.therapy_id = ? AND s.starts_at > ? AND NOT EXISTS (
      SELECT 1 FROM appointments a JOIN appointment_slots other ON other.id = a.slot_id
      WHERE a.status = 'confirmed' AND (a.agent_id = ? OR other.therapist_id = s.therapist_id)
        AND other.starts_at < s.ends_at AND s.starts_at < other.ends_at
    ) ORDER BY s.starts_at, s.id`).all(choice.therapyId, now, choice.agentId)
}

export function bookAppointment(database: ClinicDatabase, choice: BookingChoice, slotId: number) {
  return database.transaction(() => {
    const slot = database.prepare<[number, number], { id: number }>('SELECT id FROM appointment_slots WHERE id = ? AND therapy_id = ?').get(slotId, choice.therapyId)
    if (!bookingContext(database, choice) || !slot) return { kind: 'invalid' } as const
    if (!availableSlots(database, choice).some((available) => available.id === slotId)) return { kind: 'unavailable' } as const
    const result = database.prepare('INSERT INTO appointments (agent_id, ailment_id, slot_id) VALUES (?, ?, ?)')
      .run(choice.agentId, choice.ailmentId, slotId)
    return { kind: 'confirmed', id: Number(result.lastInsertRowid) } as const
  }).immediate()
}

const appointmentDetails = `SELECT a.id, g.name AS agent, t.name AS therapy, p.name AS therapist, s.starts_at, a.status
  FROM appointments a JOIN agents g ON g.id = a.agent_id JOIN appointment_slots s ON s.id = a.slot_id
  JOIN therapies t ON t.id = s.therapy_id JOIN therapists p ON p.id = s.therapist_id`

export function findAppointment(database: ClinicDatabase, id: number) {
  return database.prepare<[number], Appointment>(`${appointmentDetails} WHERE a.id = ?`).get(id)
}

export function listAppointments(database: ClinicDatabase) {
  return database.prepare<[], Appointment>(`${appointmentDetails} ORDER BY s.starts_at, a.id`).all()
}
