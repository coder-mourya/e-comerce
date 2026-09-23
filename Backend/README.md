# PD Checker API

Backend API for the PD Checker mobile app (Flutter) and admin web panel.

**Stack:** Node.js 20 · TypeScript · Fastify · PostgreSQL · Prisma

## Quick start

```bash
# 1. Start infrastructure (Postgres, Redis, MinIO)
docker compose up -d

# 2. Install dependencies
npm install

# 3. Configure environment
cp .env.example .env

# 4. Run migrations and seed
npm run db:migrate
npm run db:seed

# 5. Start dev server
npm run dev
```

> **Note:** Postgres is exposed on host port **55432** (not 5432) to avoid conflicts with local PostgreSQL. Ensure `.env` uses `127.0.0.1:55432`.

| Resource | URL |
|----------|-----|
| API root | http://localhost:3000 |
| Health | http://localhost:3000/api/v1/health |
| Swagger UI | http://localhost:3000/docs |

## Seed accounts (development)

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@yopmail.com | String@123 |
| Distributor | distributer@yopmail.com | String@123 |

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start with hot reload |
| `npm run build` | Compile TypeScript |
| `npm run start` | Run production build |
| `npm run test` | Run unit tests |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | ESLint |
| `npm run db:migrate` | Apply Prisma migrations |
| `npm run db:seed` | Seed roles and demo users |
| `npm run db:studio` | Open Prisma Studio |

## API prefix

All routes are under `/api/v1`.

### Phase 0 endpoints

- `GET /api/v1/health`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/refresh`
- `POST /api/v1/auth/logout`
- `POST /api/v1/auth/forgot-password`
- `POST /api/v1/auth/reset-password`
- `GET /api/v1/auth/me` (Bearer token)

## Project structure

```
src/
├── app.ts              # Fastify app factory
├── server.ts           # Entry point
├── config/             # Environment validation
├── common/             # Shared errors, middleware, responses
├── modules/            # Feature modules (auth, health, …)
├── plugins/            # Fastify plugins (Prisma)
└── utils/
prisma/
├── schema.prisma       # Database schema
└── seed.ts             # Seed data
docs/
└── openapi.yaml        # API contract
```

## Progress tracking

See [PD-Checker-Progress.md](../PD-Checker-Progress.md) in the repo root for phase plans and dated progress.
