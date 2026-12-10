import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { Hono } from 'hono'
import { Layout } from './layout'

export const app = new Hono()

const stylesheet = readFileSync(join(__dirname, '../static/style.css'), 'utf8')

app.get('/', (context) => context.html(`<!doctype html>${(
  <Layout><h1>AgentClinic is open for business</h1></Layout>
)}`))

app.get('/style.css', (context) => context.body(stylesheet, 200, {
  'Content-Type': 'text/css; charset=UTF-8'
}))
