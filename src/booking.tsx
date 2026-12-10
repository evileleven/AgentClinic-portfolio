import type { Hono } from 'hono'
import type { ClinicDatabase } from './database'
import { compareNames, formFields, page, recordId } from './pages'
import { appointmentTime, availableSlots, bookAppointment, bookingContext, findAppointment } from './scheduling'

export function registerBooking(app: Hono, database: ClinicDatabase) {
  app.get('/agents/:id/book', (context) => {
    const agentId = recordId(context.req.param('id'))
    const agent = agentId && database.prepare<[number], { name: string }>('SELECT name FROM agents WHERE id = ?').get(agentId)
    if (!agentId || !agent) return context.notFound()

    const ailment = context.req.query('ailment')
    const therapy = context.req.query('therapy')
    if (ailment === undefined && therapy === undefined) {
      const ailments = database.prepare<[number], { id: number; name: string }>(`SELECT i.id, i.name FROM ailments i
        JOIN agent_ailments a ON a.ailment_id = i.id WHERE a.agent_id = ?`).all(agentId).sort(compareNames)
      return page(context, 'Choose an ailment | AgentClinic', <div class="directory">
        <h1>Book for {agent.name}</h1>
        {ailments.length ? <><h2>Choose an ailment</h2><ul>{ailments.map((item) => <li key={item.id}>
          <a href={`/therapies?ailment=${item.id}&agent=${agentId}`}>{item.name}</a>
        </li>)}</ul></> : <p>No ailments are linked to this agent.</p>}
        <a href={`/agents/${agentId}`}>Back to profile</a>
      </div>)
    }

    const ailmentId = recordId(ailment)
    const therapyId = recordId(therapy)
    if (!ailmentId || !therapyId) return context.notFound()
    const choice = { agentId, ailmentId, therapyId }
    const selection = bookingContext(database, choice)
    if (!selection) return context.notFound()
    const slots = availableSlots(database, choice)
    return page(context, 'Choose a slot | AgentClinic', <div class="directory">
      <h1>Book {selection.therapy}</h1><p>{selection.agent} · {selection.ailment}</p>
      {slots.length ? <form method="post" action="/appointments">
        <input type="hidden" name="agent" value={agentId} />
        <input type="hidden" name="ailment" value={ailmentId} />
        <input type="hidden" name="therapy" value={therapyId} />
        <label>Available appointment (UTC)<select name="slot" required>
          <option value="">Select a time</option>
          {slots.map((slot) => <option key={slot.id} value={slot.id}>{appointmentTime(slot.starts_at)} · {slot.therapist}</option>)}
        </select></label>
        <button type="submit">Confirm booking</button>
      </form> : <p>No available appointments for this selection.</p>}
      <a href={`/therapies?ailment=${ailmentId}&agent=${agentId}`}>Back to therapies</a>
    </div>)
  })

  app.post('/appointments', async (context) => {
    const body = await formFields(context)
    const agentId = recordId(body.agent)
    const ailmentId = recordId(body.ailment)
    const therapyId = recordId(body.therapy)
    const slotId = recordId(body.slot)
    const invalid = () => page(context, 'Invalid booking | AgentClinic', <div class="directory">
      <h1>Invalid booking</h1><p role="alert">Choose a valid agent, ailment, recommended therapy, and slot.</p>
      <a href="/agents">Return to agents</a>
    </div>, 400)
    if (!agentId || !ailmentId || !therapyId || !slotId) return invalid()

    const result = bookAppointment(database, { agentId, ailmentId, therapyId }, slotId)
    if (result.kind === 'invalid') return invalid()
    if (result.kind === 'unavailable') return page(context, 'Appointment unavailable | AgentClinic', <div class="directory">
      <h1>Appointment unavailable</h1><p role="alert">This slot has expired or conflicts with another booking.</p>
      <a href={`/agents/${agentId}/book?ailment=${ailmentId}&therapy=${therapyId}`}>Choose another time</a>
    </div>, 409)
    return context.redirect(`/appointments/${result.id}/confirmation`, 303)
  })

  app.get('/appointments/:id/confirmation', (context) => {
    const id = recordId(context.req.param('id'))
    const appointment = id && findAppointment(database, id)
    if (!appointment) return context.notFound()
    const title = appointment.status === 'confirmed' ? 'Booking confirmed' : 'Appointment canceled'
    return page(context, `${title} | AgentClinic`, <div class="directory">
      <h1>{title}</h1><dl><dt>Agent</dt><dd>{appointment.agent}</dd><dt>Therapy</dt><dd>{appointment.therapy}</dd>
        <dt>Therapist</dt><dd>{appointment.therapist}</dd><dt>Time</dt><dd>{appointmentTime(appointment.starts_at)}</dd></dl>
      <a href="/agents">Return to agents</a>
    </div>)
  })
}
