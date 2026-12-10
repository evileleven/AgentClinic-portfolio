import { serve } from '@hono/node-server'
import { app } from './app'

serve({ fetch: app.fetch, port: Number(process.env.PORT ?? 3000) }, ({ port }) => {
  console.log(`AgentClinic is listening at http://localhost:${port}`)
})
