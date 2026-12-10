import type { Context, Hono } from 'hono'
import type { ClinicDatabase } from './database'
import { recordDemoIdentityEdit } from './demo-identities'
import { compareNames, formFields, page, recordId } from './pages'
import { appointmentTime, findAppointment, listAppointments, type Appointment } from './scheduling'

const resources = {
  agents: { singular: 'agent', fields: { name: 'Name', model_type: 'Model type', status: 'Current status' } },
  ailments: { singular: 'ailment', fields: { name: 'Name', description: 'Description' } },
  therapies: { singular: 'therapy', fields: { name: 'Name', description: 'Description' } }
} as const

type Resource = keyof typeof resources
type StaffRecord = Record<string, string | number> & { id: number; name: string; model_type?: string }
type TherapyOption = { id: number; name: string }
type FormErrors = Record<string, string>

function appointmentTable(records: Appointment[]) {
  if (!records.length) return <p>No appointments to display.</p>
  return <div class="table-scroll" role="region" aria-label="Appointments table" tabindex={0}>
    <table><caption>Appointments in UTC</caption>
      <thead><tr><th scope="col">UTC time</th><th scope="col">Agent</th><th scope="col">Therapy</th><th scope="col">Therapist</th><th scope="col">Status</th></tr></thead>
      <tbody>{records.map((record) => <tr key={record.id}>
        <td><a href={`/staff/appointments/${record.id}`} aria-label={`View appointment for ${record.agent} at ${appointmentTime(record.starts_at)}`}>
          {appointmentTime(record.starts_at)}
        </a></td><td>{record.agent}</td><td>{record.therapy}</td><td>{record.therapist}</td><td>{record.status}</td>
      </tr>)}</tbody>
    </table>
  </div>
}

export function registerStaff(app: Hono, database: ClinicDatabase) {
  app.get('/dashboard', (context) => {
    const count = database.prepare<[], { agents: number; ailments: number }>(`SELECT (SELECT COUNT(*) FROM agents) AS agents,
      (SELECT COUNT(DISTINCT ailment_id) FROM agent_ailments) AS ailments`).get()!
    const upcoming = listAppointments(database).filter((record) => record.status === 'confirmed' && record.starts_at > Date.now())
    return page(context, 'Staff dashboard | AgentClinic', <div class="directory">
      <h1>Staff dashboard</h1><p>Demo staff view. This role selector does not provide authentication or access control.</p>
      <dl><dt>Agents</dt><dd>{count.agents}</dd><dt>Open appointments</dt><dd>{upcoming.length}</dd>
        <dt>Ailments in flight</dt><dd>{count.ailments}</dd></dl>
      <ul>{Object.keys(resources).map((resource) => <li key={resource}><a href={`/staff/${resource}`}>Manage {resource}</a></li>)}
        <li><a href="/staff/appointments">View all appointments</a></li></ul>
      <h2>Upcoming appointments</h2>{appointmentTable(upcoming)}
    </div>)
  })

  app.get('/staff/appointments', (context) => page(context, 'Staff appointments | AgentClinic', <div class="directory">
    <h1>Appointments</h1>{appointmentTable(listAppointments(database))}<a href="/dashboard">Back to staff dashboard</a>
  </div>))

  app.get('/staff/appointments/:id', (context) => {
    const id = recordId(context.req.param('id'))
    const record = id && findAppointment(database, id)
    if (!record) return context.notFound()
    return page(context, 'Appointment details | AgentClinic', <div class="directory">
      <h1>Appointment details</h1><dl><dt>Agent</dt><dd>{record.agent}</dd><dt>Therapy</dt><dd>{record.therapy}</dd>
        <dt>Therapist</dt><dd>{record.therapist}</dd><dt>Time</dt><dd>{appointmentTime(record.starts_at)}</dd><dt>Status</dt><dd>{record.status}</dd></dl>
      {record.status === 'confirmed' && <form method="post" action={`/staff/appointments/${record.id}/cancel`}>
        <button type="submit">Cancel appointment</button>
      </form>}<a href="/staff/appointments">Back to appointments</a>
    </div>)
  })

  app.post('/staff/appointments/:id/cancel', (context) => {
    const id = recordId(context.req.param('id'))
    if (!id || !database.prepare("UPDATE appointments SET status = 'canceled' WHERE id = ?").run(id).changes) return context.notFound()
    return context.redirect(`/staff/appointments/${id}`, 303)
  })

  // Routes close over known tables and columns. Request values are only bound as parameters.
  for (const resource of Object.keys(resources) as Resource[]) {
    const { singular, fields } = resources[resource]
    const columns = Object.keys(fields)
    const base = `/staff/${resource}`
    const find = (id: number) => database.prepare<[number], StaffRecord>(`SELECT * FROM ${resource} WHERE id = ?`).get(id)
    const therapyChoices = () => database.prepare<[], TherapyOption>('SELECT id, name FROM therapies').all().sort(compareNames)
    const mappedTherapies = (id: number) => database.prepare<[number], TherapyOption>(`SELECT t.id, t.name FROM therapies t
      JOIN ailment_therapies a ON a.therapy_id = t.id WHERE a.ailment_id = ?`).all(id).sort(compareNames)

    const form = (context: Context, values: Record<string, string | number> = {}, selected: number[] = [], id?: number, errors: FormErrors = {}) => {
      const title = `${id ? 'Edit' : 'Create'} ${singular}`
      const invalid = Object.keys(errors).length > 0
      return page(context, `${invalid ? 'Correct errors: ' : ''}${title} | AgentClinic`, <div class="directory">
        <h1>{title}</h1>{invalid && <p class="form-feedback" role="alert">{errors.form ?? 'Correct the highlighted fields.'}</p>}
        <form method="post" action={id ? `${base}/${id}/edit` : `${base}/new`}>
          {Object.entries(fields).map(([key, label]) => {
            const error = errors[key]
            const feedback = error ? { 'aria-invalid': 'true', 'aria-describedby': `${key}-error` } : {}
            return <label key={key}>{label}
              {key === 'description' ? <textarea name={key} required maxlength={1000} {...feedback}>{values[key] ?? ''}</textarea>
                : <input name={key} value={values[key] ?? ''} required maxlength={100} {...feedback} />}
              {error && <small id={`${key}-error`}>{error}</small>}
            </label>
          })}
          {resource === 'ailments' && <fieldset aria-describedby={errors.therapy ? 'therapy-error' : undefined}>
            <legend>Recommended therapies</legend>
            {therapyChoices().map((choice) => <label key={choice.id}>
              <input type="checkbox" name="therapy" value={choice.id} checked={selected.includes(choice.id)}
                aria-invalid={errors.therapy ? 'true' : undefined} aria-describedby={errors.therapy ? 'therapy-error' : undefined} />{choice.name}
            </label>)}
            {errors.therapy && <small id="therapy-error">{errors.therapy}</small>}
          </fieldset>}
          <button type="submit">Save {singular}</button>
        </form><a href={id ? `${base}/${id}` : base}>Back to {id ? singular : resource}</a>
      </div>, invalid ? 400 : 200)
    }

    async function save(context: Context, id?: number) {
      const body = await formFields(context)
      const values = Object.fromEntries(columns.map((key) => [key, typeof body[key] === 'string' ? body[key].trim() : '']))
      const rawTherapies = body.therapy === undefined ? [] : Array.isArray(body.therapy) ? body.therapy : [body.therapy]
      const selections = rawTherapies.map(recordId)
      const selected = [...new Set(selections.filter((value): value is number => value !== undefined))]
      const errors: FormErrors = {}
      for (const [key, label] of Object.entries(fields)) {
        const max = key === 'description' ? 1000 : 100
        if (Array.isArray(body[key])) errors[key] = `Submit ${label.toLowerCase()} only once.`
        else if (!values[key]) errors[key] = `${label} is required.`
        else if (values[key].length > max) errors[key] = `${label} must be ${max} characters or fewer.`
      }
      if (rawTherapies.length && resource !== 'ailments') errors.form = 'This form does not accept recommended therapies.'
      else if (selections.some((value) => value === undefined)) errors.therapy = 'Select only available therapies.'
      if (Object.keys(errors).length) return form(context, values, selected, id, errors)
      const saved = database.transaction(() => {
        const previous = id === undefined ? undefined : find(id)
        if (id !== undefined && !previous) return { kind: 'missing' } as const
        if (selected.length) {
          const exists = database.prepare('SELECT 1 FROM therapies WHERE id = ?')
          if (selected.some((therapy) => !exists.get(therapy))) return { kind: 'invalid' } as const
        }
        const params = columns.map((key) => values[key])
        let savedId: number
        if (previous) {
          savedId = previous.id
          database.prepare(`UPDATE ${resource} SET ${columns.map((key) => `${key} = ?`).join(', ')} WHERE id = ?`).run(...params, savedId)
          recordDemoIdentityEdit(database, resource, savedId, previous, { name: values.name, model_type: values.model_type })
        } else {
          savedId = Number(database.prepare(`INSERT INTO ${resource} (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`).run(...params).lastInsertRowid)
        }
        if (resource === 'ailments') {
          database.prepare('DELETE FROM ailment_therapies WHERE ailment_id = ?').run(savedId)
          const add = database.prepare('INSERT INTO ailment_therapies (ailment_id, therapy_id) VALUES (?, ?)')
          for (const therapy of selected) add.run(savedId, therapy)
        }
        return { kind: 'saved', id: savedId } as const
      }).immediate()
      if (saved.kind === 'missing') return context.notFound()
      if (saved.kind === 'invalid') return form(context, values, selected, id, { therapy: 'Select only available therapies.' })
      return context.redirect(`${base}/${saved.id}`, 303)
    }

    app.get(base, (context) => {
      const records = database.prepare<[], StaffRecord>(`SELECT id, name FROM ${resource}`).all().sort(compareNames)
      return page(context, `Manage ${resource} | AgentClinic`, <div class="directory">
        <h1>Manage {resource}</h1><p><a href={`${base}/new`}>Create {singular}</a></p>
        {records.length ? <ul>{records.map((record) => <li key={record.id}><a href={`${base}/${record.id}`}>{record.name}</a></li>)}</ul>
          : <p>No records are available.</p>}<a href="/dashboard">Back to staff dashboard</a>
      </div>)
    })
    app.get(`${base}/new`, (context) => form(context))
    app.post(`${base}/new`, (context) => save(context))
    app.get(`${base}/:id`, (context) => {
      const id = recordId(context.req.param('id'))
      const record = id && find(id)
      if (!record) return context.notFound()
      const mapped = resource === 'ailments' ? mappedTherapies(record.id) : []
      return page(context, `${record.name} | AgentClinic Staff`, <div class="directory">
        <h1>{record.name}</h1><dl>{Object.entries(fields).map(([key, label]) => <div key={key}>
          <dt>{label}</dt><dd>{record[key]}</dd>
        </div>)}</dl>
        {resource === 'ailments' && <><h2>Recommended therapies</h2>{mapped.length ? <ul>{mapped.map((therapy) => <li key={therapy.id}>{therapy.name}</li>)}</ul>
          : <p>No mapped therapies.</p>}</>}
        <p><a href={`${base}/${record.id}/edit`}>Edit {singular}</a></p><a href={base}>Back to {resource}</a>
      </div>)
    })
    app.get(`${base}/:id/edit`, (context) => {
      const id = recordId(context.req.param('id'))
      const record = id && find(id)
      return record ? form(context, record, resource === 'ailments' ? mappedTherapies(record.id).map((row) => row.id) : [], record.id) : context.notFound()
    })
    app.post(`${base}/:id/edit`, (context) => {
      const id = recordId(context.req.param('id'))
      return id ? save(context, id) : context.notFound()
    })
  }
}
