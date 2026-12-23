# @rbs-ai/api

[中文](./README.md) | English

AI big-screen backend service built with NestJS + TypeORM. It currently contains a minimal task and SSE MOCK loop and retains the four conversation tables and health endpoints. See [Architecture](../../docs/architecture.md).

## Features

- Four conversation tables: conversation / turn / step / message
- TypeORM entities and migrations, synchronize disabled
- .env validation; the service fails to start when a required variable is missing
- Health endpoints: /test, /test/db
- Task MOCK: `POST /task/start` receives `{ input, channel }`; `POST /task/stop` stops by `taskId`; only one task runs at a time
- Browser SSE: `GET /sse/events?channel=<channel>`; every connection in the same channel receives `agent_text`, while different channels are isolated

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
pnpm --filter @rbs-ai/api migration:run
```

## Usage

From the repository root:

```sh
pnpm dev:api
```

Listens on http://127.0.0.1:8866 by default.

Build and run:

```sh
pnpm --filter @rbs-ai/api build
pnpm --filter @rbs-ai/api start
```

Commands:

| Command | Description |
|---|---|
| `pnpm --filter @rbs-ai/api migration:run` | run migrations |
| `pnpm --filter @rbs-ai/api migration:revert` | revert the last migration |
| `pnpm --filter @rbs-ai/api typecheck` | type check |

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
| GET | /sse/events?channel=0 | open a browser SSE connection for a channel |
| POST | /task/start | submit `{ input, channel }` to start a task MOCK and return a `taskId` |
| POST | /task/stop | stop the task MOCK by `taskId` |

`/task/start` and `/task/stop` return `{ success, errorMsg, data }`; SSE events contain only `{ type: "agent_text", payload }`. The channel is only a receiver routing key, not an authentication credential; playground currently passes `"0"` for everyone, so multiple pages receive the same output.

### Schema

See [conversation storage](../../docs/design/conversation-schema.md).

## Examples

```sh
curl http://127.0.0.1:8866/test
curl http://127.0.0.1:8866/test/db
```

## Constraints

- Tasks are an in-memory, single-task MOCK; they do not call a real agent or write the database, and there is no authentication or multi-tenancy
- Migrations are the source of truth for the schema; update the schema document after table changes

## Contributing

Read [AGENTS.md](../../AGENTS.md) and [docs/principles.md](../../docs/principles.md) before contributing.

## Maintainers

tangjiahui-cn

## License

MIT
