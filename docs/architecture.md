# 架构设计

本项目是一个「自然语言搭建可编辑器大屏」的 Agent 助手。核心思想是 `“前端薄 UI 入口 + 后端核心状态处理 + 逐步骤写库”`。

> 改 `packages/editor/src` 前，先读 [编辑器架构](./design/editor-architecture.md)。

## 核心设计

前端助手为薄UI入口，不持有状态，刷新即同步后端历史对话记录。后端 Agent 服务负责识别用户意图，并设计计划、执行任务，并逐步骤写库，入库数据作为唯一事实源。

- 前端：编辑器、对话助手（同步状态 + 修改编辑器 + 创建对话任务）
- 后端：Agent 服务（逐步骤落库）
- 数据库：写入 block 级步骤数据（文本格式）

### 通信层

采用 「SSE + HTTP」 实现数据传输通道。后端共用一条 SSE 流传输数据给前端，前端通过 HTTP Post 提交任务或工具处理结果给后端。

### 对话数据

对话记录分四层结构，最小写入单元为 block。

- conversation：会话级
- turn：单轮回答级
- step：单次模型调用（一条 assistant message）
- block：单个内容块（input / text / thinking / tool_use / tool_result）

> 改对话表结构前，必须先读并同步更新 [对话存储结构](./design/conversation-schema.md)。

## 架构演进

- v0：实现一个最小MVP（前端后端通过 SSE + HTTP 实现对话搭建页面，无需持久化状态）。
- v1：状态一致性（重试/中止继续/刷新复现）
- （其余待定 ...）
