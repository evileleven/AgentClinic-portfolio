import { serve } from '@hono/node-server'
import { createApp } from './app'
import { openDatabase } from './database'

const database = openDatabase()
const app = createApp(database, console.log)

const hostname = process.env.HOST?.trim() || '127.0.0.1'
const urlHost = hostname.includes(':') ? `[${hostname}]` : hostname

const server = serve({ fetch: app.fetch, hostname, port: Number(process.env.PORT ?? 3000) }, ({ port }) => {
  console.log(`AgentClinic is listening at http://${urlHost}:${port}`)
})
server.on('close', () => database.close())
