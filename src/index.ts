import { serve } from '@hono/node-server'
import { createApp } from './app'
import { openDatabase } from './database'

const database = openDatabase()
const app = createApp(database)

const server = serve({ fetch: app.fetch, port: Number(process.env.PORT ?? 3000) }, ({ port }) => {
  console.log(`AgentClinic is listening at http://localhost:${port}`)
})
server.on('close', () => database.close())
