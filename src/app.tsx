import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { Hono } from 'hono'
import { registerBooking } from './booking'
import type { ClinicDatabase } from './database'
import { compareNames, page, recordId } from './pages'
import { registerStaff } from './staff'

type Agent = { id: number; name: string; model_type: string; status: string }
type Ailment = { id: number; name: string; description: string }

const stylesheet = readFileSync(join(__dirname, '../static/style.css'), 'utf8')
const picoStylesheet = readFileSync(require.resolve('@picocss/pico/css/pico.min.css'), 'utf8')

export function createApp(database: ClinicDatabase, logRequest?: (entry: string) => void) {
  const app = new Hono()

  if (logRequest) app.use('*', async (context, next) => {
    await next()
    logRequest(`${context.req.method} ${context.res.status}`)
  })

  app.get('/', (context) => page(context, 'AgentClinic', <h1>AgentClinic is open for business</h1>))
  app.notFound((context) => page(context, 'Page not found | AgentClinic', <div class="directory">
    <h1>Page not found</h1><a href="/">Back to home</a>
  </div>, 404))
  app.get('/style.css', (context) => context.body(stylesheet, 200, { 'Content-Type': 'text/css; charset=UTF-8' }))
  app.get('/pico.css', (context) => context.body(picoStylesheet, 200, { 'Content-Type': 'text/css; charset=UTF-8' }))
  app.onError((error, context) => {
    if ('code' in error && typeof error.code === 'string' && error.code.startsWith('SQLITE_BUSY')) {
      return page(context, 'Please try again | AgentClinic', <div class="directory">
        <h1>Please try again</h1><p role="alert">The clinic database is busy. Try again in a moment.</p>
      </div>, 503)
    }
    return page(context, 'Something went wrong | AgentClinic', <div class="directory">
      <h1>Something went wrong</h1><p role="alert">The request could not be completed.</p><a href="/">Return home</a>
    </div>, 500)
  })

  app.get('/agents', (context) => {
    const agents = database.prepare<[], Agent>('SELECT * FROM agents').all().sort(compareNames)
    return page(context, 'Agents | AgentClinic', <div class="directory">
      <h1>Agents</h1>
      {agents.length ? agents.map((agent) => <article key={agent.id}>
        <h2><a href={`/agents/${agent.id}`}>{agent.name}</a></h2>
        <p>{agent.model_type} · {agent.status}</p>
      </article>) : <p>No agent profiles are available.</p>}
    </div>)
  })

  app.get('/agents/:id', (context) => {
    const id = recordId(context.req.param('id'))
    const agent = id
      ? database.prepare<[number], Agent>('SELECT * FROM agents WHERE id = ?').get(id)
      : undefined
    if (!agent) return page(context, 'Agent not found | AgentClinic', <div class="directory">
      <h1>Agent not found</h1><a href="/agents">Back to agents</a>
    </div>, 404)

    const ailments = database.prepare<[number], Ailment>(`SELECT ailments.* FROM ailments
      JOIN agent_ailments ON agent_ailments.ailment_id = ailments.id
      WHERE agent_ailments.agent_id = ?`).all(agent.id).sort(compareNames)
    return page(context, `${agent.name} | AgentClinic`, <div class="directory">
      <h1>{agent.name}</h1>
      <dl><dt>Model type</dt><dd>{agent.model_type}</dd><dt>Current status</dt><dd>{agent.status}</dd></dl>
      <h2>Presenting complaints</h2>
      {ailments.length ? <ul>{ailments.map((ailment) => <li key={ailment.id}>
        <a href={`/ailments?agent=${agent.id}#ailment-${ailment.id}`}>{ailment.name}</a>
      </li>)}</ul> : <p>No ailments are linked to this agent.</p>}
      <p><a href={`/agents/${agent.id}/book`}>Book an appointment</a></p>
      <a href="/agents">Back to agents</a>
    </div>)
  })

  app.get('/ailments', (context) => {
    const agentFilter = context.req.query('agent')
    const agentId = recordId(agentFilter)
    if (agentFilter !== undefined && (!agentId || !database.prepare('SELECT 1 FROM agents WHERE id = ?').get(agentId))) return context.notFound()
    const ailments = (agentId
      ? database.prepare<[number], Ailment>(`SELECT i.* FROM ailments i JOIN agent_ailments a ON a.ailment_id = i.id
        WHERE a.agent_id = ?`).all(agentId)
      : database.prepare<[], Ailment>('SELECT * FROM ailments').all()).sort(compareNames)
    return page(context, 'Ailments | AgentClinic', <div class="directory">
      <h1>Ailments</h1>
      {ailments.length ? ailments.map((ailment) => <article key={ailment.id} id={`ailment-${ailment.id}`}>
        <h2>{ailment.name}</h2><p>{ailment.description}</p>
        <a href={`/therapies?ailment=${ailment.id}${agentId ? `&agent=${agentId}` : ''}`}>Find therapies for {ailment.name}</a>
      </article>) : <p>{agentId ? 'No ailments are linked to this agent.' : 'No ailments are available.'}</p>}
      {agentId && <a href={`/agents/${agentId}`}>Back to profile</a>}
    </div>)
  })

  app.get('/therapies', (context) => {
    const filter = context.req.query('ailment')
    const ailment = filter === undefined ? undefined : database.prepare<[number | null], Ailment>('SELECT * FROM ailments WHERE id = ?')
      .get(recordId(filter) ?? null)
    if (filter !== undefined && !ailment) return context.notFound()
    const agentFilter = context.req.query('agent')
    const agentId = recordId(agentFilter)
    if (agentFilter !== undefined && (!agentId || !ailment || !database.prepare('SELECT 1 FROM agent_ailments WHERE agent_id = ? AND ailment_id = ?').get(agentId, ailment.id))) {
      return context.notFound()
    }
    const therapies = (ailment ? database.prepare<[number], Ailment>(`SELECT therapies.* FROM therapies
      JOIN ailment_therapies ON therapy_id = therapies.id WHERE ailment_id = ?`).all(ailment.id)
      : database.prepare<[], Ailment>('SELECT * FROM therapies').all()).sort(compareNames)
    const title = ailment ? `Therapies for ${ailment.name}` : 'Therapies'
    return page(context, `${title} | AgentClinic`, <div class="directory">
      <h1>{title}</h1>
      {therapies.length ? therapies.map((therapy) => <article key={therapy.id}>
        <h2>{therapy.name}</h2><p>{therapy.description}</p>
        {agentId && ailment && <a href={`/agents/${agentId}/book?ailment=${ailment.id}&therapy=${therapy.id}`}>Choose {therapy.name}</a>}
      </article>) : <p>No therapies are available for this selection.</p>}
      {agentId && <a href={`/agents/${agentId}/book`}>Choose another ailment</a>}
    </div>)
  })

  registerBooking(app, database)
  registerStaff(app, database)

  return app
}
