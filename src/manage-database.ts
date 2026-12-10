import { openDatabase, seedDemoData } from './database'

const database = openDatabase()
try {
  const seed = process.argv.includes('--seed')
  if (seed) seedDemoData(database)
  console.log(seed ? 'AgentClinic demo data is ready.' : 'AgentClinic migrations are up to date.')
} finally {
  database.close()
}
