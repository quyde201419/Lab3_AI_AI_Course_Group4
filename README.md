# Event Hub

Small event + sign-up app used for the AI Engineering course labs.

## Run locally

```bash
cp server/.env.example server/.env
npm install
npm run dev
```

- UI: http://localhost:5173
- API: http://localhost:3001/api/events

Database: SQLite file at `server/prisma/dev.db`. Migrations are applied automatically when the server starts (`prisma migrate deploy`). To create a new migration:

```bash
cd server
npx prisma migrate dev --name <name>
```

## Docs
- Requirements: [docs/PRD.md](docs/PRD.md)
- Agent rules: [CLAUDE.md](CLAUDE.md)
