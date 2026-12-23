# @rbs-ai/api

中文 | [English](./README.en.md)

AI 大屏后端服务：NestJS + TypeORM。当前包含 task 与 SSE 的最小 MOCK 链路，并保留对话四表与自检接口。整体设计见 [架构设计](../../docs/architecture.md)。

## 功能

- conversation / turn / step / message 四张对话表
- TypeORM 实体与迁移，关闭 synchronize
- .env 配置校验，缺少必需变量时启动失败
- 自检接口 /test、/test/db
- task MOCK：`POST /task/start` 接收 `{ input, channel }`，`POST /task/stop` 按 `taskId` 停止；同一时间只运行一个任务
- 浏览器 SSE：`GET /sse/events?channel=<channel>`，同一 channel 的多个连接都会收到 `agent_text`，不同 channel 相互隔离

## 安装

要求 Node >= 22、MySQL 8.0。

1. 创建数据库：

```sql
CREATE DATABASE IF NOT EXISTS rbs_ai DEFAULT CHARACTER SET utf8mb4;
```

2. 复制 `.env.example` 为 `.env`，填写连接信息。`.env` 不提交。

3. 安装依赖（仓库根目录）：

```sh
pnpm install
```

4. 执行迁移：

```sh
pnpm --filter @rbs-ai/api migration:run
```

## 使用

在仓库根目录：

```sh
pnpm dev:api
```

默认监听 http://127.0.0.1:8866。

构建并运行：

```sh
pnpm --filter @rbs-ai/api build
pnpm --filter @rbs-ai/api start
```

命令：

| 命令 | 说明 |
|---|---|
| `pnpm --filter @rbs-ai/api migration:run` | 执行迁移 |
| `pnpm --filter @rbs-ai/api migration:revert` | 回滚上一份迁移 |
| `pnpm --filter @rbs-ai/api typecheck` | 类型检查 |

## API 与配置

环境变量：

| 变量 | 说明 |
|---|---|
| DB_HOST | 数据库地址 |
| DB_PORT | 数据库端口 |
| DB_USERNAME | 数据库用户名 |
| DB_PASSWORD | 数据库密码 |
| DB_DATABASE | 数据库名 |
| PORT | 服务端口，默认 8866 |

接口：

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | /test | 服务自检 |
| GET | /test/db | 数据库连通自检，执行 SELECT 1 |
| GET | /sse/events?channel=0 | 按 channel 建立浏览器 SSE 连接 |
| POST | /task/start | 提交 `{ input, channel }` 启动 task MOCK，返回 `taskId` |
| POST | /task/stop | 按 `taskId` 停止 task MOCK |

`/task/start` 与 `/task/stop` 返回 `{ success, errorMsg, data }`；SSE 事件只包含 `{ type: "agent_text", payload }`。channel 只做接收方路由，不是鉴权凭据；本轮 playground 固定传 `"0"`，因此多个页面会收到同一份输出。

### 表结构

见 [对话存储结构](../../docs/design/conversation-schema.md)。

## 示例

```sh
curl http://127.0.0.1:8866/test
curl http://127.0.0.1:8866/test/db
```

## 约束

- task 为内存中的单任务 MOCK，不调用真实 agent，不写数据库；不支持鉴权与多租户
- 表结构以迁移文件为准，修改后同步更新上述文档

## 贡献

提交前先读 [AGENTS.md](../../AGENTS.md) 与 [docs/principles.md](../../docs/principles.md)。

## 维护者

tangjiahui-cn

## 许可

MIT
