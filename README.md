# SnagDrop Backend

V1 backend foundation for SnagDrop, a limited-time voucher claim and redemption system.

## What is included

- **NestJS modules** keep health, auth, merchants, campaigns, and vouchers separated as the API grows. The four business modules are empty placeholders for now.
- **PostgreSQL 18** runs locally through Docker Compose. The named volume preserves database files between container restarts.
- **TypeORM migrations** are the only schema-change mechanism; automatic schema synchronization is disabled.
- **Global request validation** rejects unknown DTO fields and transforms incoming values before controllers receive them.
- **`GET /health`** executes a query against PostgreSQL and returns a service-unavailable response if the database cannot be reached.
- **No Redis, queue, or authentication implementation** is included in this V1 foundation.

## Local setup

1. Copy `.env.example` to `.env` and adjust credentials if needed.
2. Start PostgreSQL only: `docker compose -f docker-compose.yml up -d postgres`
3. Install dependencies: `npm install`
4. Run migrations: `npm run migration:run`
5. Start the API: `npm run start:dev`

The API listens on port `3000` by default. Check `http://localhost:3000/health` to verify the API and database connection.

## Live-reload development with Docker Compose

Run `docker compose up --build` to start PostgreSQL and the API. The override file mounts the project into the API container and runs Nest in watch mode, so source edits are picked up without rebuilding the image. The first run builds the development image; rebuild the API image after changing dependencies in `package.json`.

## Run the API in Docker

Build the production image with `docker build -t snagdrop-backend .`. After starting PostgreSQL with Compose, run the API container with:

```sh
docker run --rm --env-file .env -e DB_HOST=host.docker.internal -p 3000:3000 snagdrop-backend
```

The multi-stage Dockerfile compiles TypeScript in a build stage and installs production dependencies only in the runtime image. `.dockerignore` keeps local dependencies, build output, and environment credentials out of the build context.

## Migrations

Create a migration from entity changes with:

```sh
npm run migration:generate -- src/database/migrations/DescribeChange
```

Or create an empty migration to write manually:

```sh
npm run migration:create -- src/database/migrations/DescribeChange
```

Apply migrations with `npm run migration:run` and undo the latest migration with `npm run migration:revert`.

The application and TypeORM CLI share `.env` database settings. `synchronize` and automatic migration execution are both disabled, so schema changes happen only when migrations are explicitly run. For a compiled deployment, run `npm run build` followed by `npm run migration:run:prod`; the production image includes the compiled DataSource and TypeORM CLI for this explicit migration step.
