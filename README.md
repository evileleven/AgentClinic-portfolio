# AgentClinic

## Run the Phase 2 demo

Use Node.js 22.12 or later. From the repository root, run:

```sh
npm ci
npm run db:migrate
npm run db:seed
npm run dev
```

Open `http://localhost:3000`, select **Agents**, and open Ada's profile. Follow a linked ailment to the catalog, or view Grace's profile to see the empty state. The seed command is safe to run again. The local database defaults to `data/agent-profiles.sqlite`; set `AGENTCLINIC_DB` to use another file.

Run `npm test` to compile TypeScript and run the Vitest suite. To run the compiled server, use `npm run build` followed by `node dist/index.js`.

## Input from stakeholders

- Mary in engineering wants a reliable site with a popular stack based on TypeScript, giving agents and staff a dashboard for easy access.
- Susan in product has a set of features about agents and their ailments, therapies, and booking appointments.
- Steve in marketing wants an attractive site that works well with a modern browser.
