import { expect, test } from 'vitest'
import { createApp } from '../dist/app.js'
import { openDatabase, seedDemoData } from '../dist/database.js'
import { availableSlots, bookAppointment } from '../dist/scheduling.js'

test('booking and staff pages provide navigation, focus targets, and labeled controls', async () => {
  const database = openDatabase(':memory:')
  try {
    seedDemoData(database)
    const choice = { agentId: 1, ailmentId: 1, therapyId: 1 }
    bookAppointment(database, choice, availableSlots(database, choice)[0].id)
    const app = createApp(database)
    const booking = await (await app.request('/agents/1/book?ailment=1&therapy=1')).text()
    expect(booking).toContain('<a class="skip-link" href="#main-content">Skip to main content</a>')
    expect(booking).toContain('<main id="main-content" tabindex="-1">')
    expect(booking).toContain('<label>Available appointment (UTC)<select name="slot"')
    expect(booking).toContain('aria-label="Demo role selector"')
    expect(booking).toContain('aria-describedby="demo-role-notice"')
    expect(booking).toContain('Demo mode only — no authentication or access control is provided.')

    const staff = await (await app.request('/dashboard')).text()
    expect(staff).toContain('role="region" aria-label="Appointments table" tabindex="0"')
    expect(staff).toContain('<caption>Appointments in UTC</caption>')
    expect(staff).toContain('<th scope="col">UTC time</th>')

    const editor = await (await app.request('/staff/ailments/1/edit')).text()
    expect(editor).toContain('<fieldset><legend>Recommended therapies</legend>')
    expect(editor).toMatch(/<label>.*<input type="checkbox" name="therapy"/s)

    const invalid = await app.request('/appointments', { method: 'POST', body: new URLSearchParams() })
    expect(invalid.status).toBe(400)
    expect(await invalid.text()).toContain('role="alert"')
  } finally {
    database.close()
  }
})
