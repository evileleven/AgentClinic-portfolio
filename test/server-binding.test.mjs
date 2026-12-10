import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { createInterface } from 'node:readline'
import { expect, test } from 'vitest'

test.each([
  [undefined, '127.0.0.1'],
  ['::1', '[::1]']
])('the compiled server uses the configured host %j', async (host, expected) => {
  const { HOST: _ignored, ...inherited } = process.env
  const env = { ...inherited, PORT: '0', AGENTCLINIC_DB: ':memory:', ...(host === undefined ? {} : { HOST: host }) }
  const server = spawn(process.execPath, ['dist/index.js'], { env, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true })
  const exited = once(server, 'exit')
  const lines = createInterface({ input: server.stdout })
  let stderr = ''
  server.stderr.setEncoding('utf8').on('data', (chunk) => { stderr += chunk })

  try {
    const url = await Promise.race([
      once(lines, 'line').then(([line]) => line.slice('AgentClinic is listening at '.length)),
      exited.then(([code]) => { throw new Error(`Server exited with code ${code}: ${stderr}`) })
    ])
    expect(new URL(url).hostname).toBe(expected)
    const response = await fetch(url, { signal: AbortSignal.timeout(3000) })
    expect(response.status).toBe(200)
    expect(await response.text()).toContain('AgentClinic is open for business')
  } finally {
    lines.close()
    server.kill()
    await exited
  }
}, 10000)
