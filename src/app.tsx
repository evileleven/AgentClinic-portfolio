import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { Hono, type Context } from 'hono'
import type { Child } from 'hono/jsx'
import { openDatabase, type ClinicDatabase } from './database'
import { Layout } from './layout'

type Agent = { id: number; name: string; model_type: string; status: string }
type Ailment = { id: number; name: string; description: string }

const stylesheet = readFileSync(join(__dirname, '../static/style.css'), 'utf8')
const picoStylesheet = readFileSync(require.resolve('@picocss/pico/css/pico.min.css'), 'utf8')

function page(context: Context, content: Child, status: 200 | 404 = 200) {
  return context.html(`<!doctype html>${<Layout>{content}</Layout>}`, status)
}

export function createApp(database: ClinicDatabase) {
  const app = new Hono()

  app.get('/', (context) => page(context, <h1>AgentClinic is open for business</h1>))
  app.get('/style.css', (context) => context.body(stylesheet, 200, { 'Content-Type': 'text/css; charset=UTF-8' }))
  app.get('/pico.css', (context) => context.body(picoStylesheet, 200, { 'Content-Type': 'text/css; charset=UTF-8' }))

  app.get('/agents', (context) => {
    const agents = database.prepare('SELECT * FROM agents ORDER BY name COLLATE NOCASE, id').all() as Agent[]
    return page(context, <div class="directory">
      <h1>Agents</h1>
      {agents.length ? agents.map((agent) => <article key={agent.id}>
        <h2><a href={`/agents/${agent.id}`}>{agent.name}</a></h2>
        <p>{agent.model_type} · {agent.status}</p>
      </article>) : <p>No agent profiles are available.</p>}
    </div>)
  })

  app.get('/agents/:id', (context) => {
    const rawId = context.req.param('id')
    const id = Number(rawId)
    const agent = /^[1-9]\d*$/.test(rawId) && Number.isSafeInteger(id)
      ? database.prepare('SELECT * FROM agents WHERE id = ?').get(id) as Agent | undefined
      : undefined
    if (!agent) return page(context, <div class="directory">
      <h1>Agent not found</h1><a href="/agents">Back to agents</a>
    </div>, 404)

    const ailments = database.prepare(`SELECT ailments.* FROM ailments
      JOIN agent_ailments ON agent_ailments.ailment_id = ailments.id
      WHERE agent_ailments.agent_id = ? ORDER BY name COLLATE NOCASE, ailments.id`).all(agent.id) as Ailment[]
    return page(context, <div class="directory">
      <h1>{agent.name}</h1>
      <dl><dt>Model type</dt><dd>{agent.model_type}</dd><dt>Current status</dt><dd>{agent.status}</dd></dl>
      <h2>Presenting complaints</h2>
      {ailments.length ? <ul>{ailments.map((ailment) => <li key={ailment.id}>
        <a href={`/ailments#ailment-${ailment.id}`}>{ailment.name}</a>
      </li>)}</ul> : <p>No ailments are linked to this agent.</p>}
      <a href="/agents">Back to agents</a>
    </div>)
  })

  app.get('/ailments', (context) => {
    const ailments = database.prepare('SELECT * FROM ailments ORDER BY name COLLATE NOCASE, id').all() as Ailment[]
    return page(context, <div class="directory">
      <h1>Ailments</h1>
      {ailments.length ? ailments.map((ailment) => <article key={ailment.id} id={`ailment-${ailment.id}`}>
        <h2>{ailment.name}</h2><p>{ailment.description}</p>
      </article>) : <p>No ailments are available.</p>}
    </div>)
  })

  return app
}
