# Spec Delta

## MODIFIED Requirements

### Requirement: 三类目录边界

仓库必须（MUST）按 `apps/*`（可部署前端应用）、`server/*`（可部署后端服务）、`packages/*`（可发布或共享包）组织；编辑器源码位于 `packages/editor`，SDK 演示应用位于 `apps/playground`，后端服务位于 `server/api`，前后端共享的流式事件协议位于 `packages/agent-protocol`。

#### Scenario: workspace 识别三类目录

- **WHEN** 在仓库根目录执行 `pnpm install`
- **THEN** `packages/editor`、`packages/agent-protocol`、`apps/playground` 与 `server/api` 均被识别为 workspace 包

#### Scenario: server 服务不参与根构建

- **WHEN** 在根目录执行构建命令
- **THEN** 不会尝试构建 `server/api`
