# @rbs-ai/agent

[中文](./README.md) | English

AI big-screen backend service: NestJS + TypeORM managing the four conversation tables, providing the conversation storage layer for the big-screen Agent. See [Architecture](../../docs/architecture.md).

## Features

- Four conversation tables: conversation / turn / step / block
- TypeORM entities and migrations, synchronize disabled
- .env validation; the service fails to start when a required variable is missing
- Health endpoints: /test, /test/db

## Install

Requires Node >= 22 and MySQL 8.0.

1. Create the database:

```sql
CREATE DATABASE IF NOT EXISTS rbs_ai DEFAULT CHARACTER SET utf8mb4;
```

2. Copy `.env.example` to `.env` and fill in the connection. `.env` is not committed.

3. Install dependencies (repository root):

```sh
pnpm install
```

4. Run migrations:

```sh
pnpm --filter @rbs-ai/agent migration:run
```

## Usage

From the repository root:

```sh
pnpm dev:agent
```

Listens on http://127.0.0.1:8866 by default.

Build and run:

```sh
pnpm --filter @rbs-ai/agent build
pnpm --filter @rbs-ai/agent start
```

Commands:

| Command | Description |
|---|---|
| `pnpm --filter @rbs-ai/agent migration:run` | run migrations |
| `pnpm --filter @rbs-ai/agent migration:revert` | revert the last migration |
| `pnpm --filter @rbs-ai/agent typecheck` | type check |

## API / Configuration

Environment variables:

| Variable | Description |
|---|---|
| DB_HOST | database host |
| DB_PORT | database port |
| DB_USERNAME | database user |
| DB_PASSWORD | database password |
| DB_DATABASE | database name |
| PORT | service port, default 8866 |

Endpoints:

| Method | Path | Description |
|---|---|---|
| GET | /test | service health |
| GET | /test/db | database connectivity, runs SELECT 1 |

### Schema

See [conversation storage](../../docs/design/conversation-schema.md).

## Examples

```sh
curl http://127.0.0.1:8866/test
curl http://127.0.0.1:8866/test/db
```

## Constraints

- Provides only the four conversation tables and health endpoints; no mock agent, business endpoints, SSE, auth, or multi-tenancy
- Migrations are the source of truth for the schema; update the schema document after table changes

## Contributing

Read [AGENTS.md](../../AGENTS.md) and [docs/principles.md](../../docs/principles.md) before contributing.

## Maintainers

tangjiahui-cn

## License

MIT
