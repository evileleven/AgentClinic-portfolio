# AgentClinic

## Run the AgentClinic MVP

Use Node.js 22.12 or later. From the repository root, install the locked dependencies. On Windows x64 with npm 10, use `npm ci --ignore-scripts` to use the bundled native binaries. Plain `npm ci` can try to rebuild `better-sqlite3` and require a compatible Visual C++ toolchain.

```sh
npm ci --ignore-scripts
npm run db:migrate
npm run db:seed
npm run dev
```

Open `http://127.0.0.1:3000` and try the demo:

1. Choose the **Agent** demo role and open **Ada**. Select **Book an appointment**, choose **Prompt fatigue**, and choose **Guided prompt break**.
2. Select an available time and confirm the booking. The picker, confirmation, and staff appointments all display the clinic timezone, **UTC**.
3. Choose the **Staff** demo role. Open the appointment from the dashboard, cancel it, and verify that the slot is available again. Use staff navigation to create, view, or edit agents, ailments, and therapies. Ailment editing includes recommended therapy mappings.

The role selector is for a local teaching demo. It provides neither authentication nor access control. Use fictional data.

The database defaults to `data/agent-profiles.sqlite`. Set `AGENTCLINIC_DB` to another file for a separate demo. Run `npm run db:seed` before the walkthrough to add 30-minute slots for the next three UTC days. Repeat runs add missing future slots and preserve existing bookings and staff edits. Demo fixture keys are independent of staff record IDs. If a tracked fixture's identity changes outside the staff workflow, seeding stops with a clear error and rolls back. For a fresh demo, use a new database file.

The server binds to `127.0.0.1` by default. Set `PORT` to an available port if 3000 is already in use. Set `HOST` only if you explicitly want a different bind address. A LAN address or `0.0.0.0` can expose the demo's unauthenticated staff forms and appointment actions to anyone who can reach the server. Keep loopback binding for normal local use and never expose the demo to a public or untrusted network.

Run `npm test` to compile TypeScript and run the Vitest suite. To run the compiled server, use `npm run build` followed by `node dist/index.js`.

## Input from stakeholders

- Mary in engineering wants a reliable site with a popular stack based on TypeScript, giving agents and staff a dashboard for easy access.
- Susan in product has a set of features about agents and their ailments, therapies, and booking appointments.
- Steve in marketing wants an attractive site that works well with a modern browser.
