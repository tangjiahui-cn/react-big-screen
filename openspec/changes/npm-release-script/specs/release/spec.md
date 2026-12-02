# Spec Delta

## Purpose

定义在仓库根目录执行的一键发布能力，覆盖可发布包范围、主子包锁步版本、根 CHANGELOG、registry 预检、发布与续发，以及 Turborepo 构建编排和失败恢复。

## ADDED Requirements

### Requirement: 一键发布入口

根 `package.json` 必须（MUST）提供 `release` 命令，执行后完成预检、版本选择、构建、CHANGELOG、commit/tag 与发布，调用方不需要再手动执行其中任一步骤。

#### Scenario: 执行发布命令

- **WHEN** 在仓库根目录执行 `pnpm release`
- **THEN** 命令按预检、版本选择、构建、CHANGELOG、commit/tag、发布、校验的顺序执行

#### Scenario: 只打印计划

- **WHEN** 执行 `pnpm release --dry-run`
- **THEN** 只输出发布计划，不修改文件、不创建 commit/tag、不发布

### Requirement: 可发布包范围

可发布包必须（MUST）由 workspace 包中原始 `package.json` 的 `private` 字段严格等于 `false` 判定；`private` 为 `true` 或未声明该字段的包不进入发布清单。

#### Scenario: 只发布 private false 包

- **WHEN** workspace 中 editor 为 `private: false`，playground 与 root 为 `private: true`
- **THEN** 发布清单只包含 editor，playground 与 root 只同步版本

#### Scenario: 缺省 private 不发布

- **WHEN** 某个 workspace 包没有声明 `private` 字段
- **THEN** 该包不进入发布清单

#### Scenario: 没有可发布包

- **WHEN** 所有 workspace 包都不是 `private: false`
- **THEN** 发布在预检阶段中止

### Requirement: 锁步版本

每次发布必须（MUST）把所有 workspace 包更新到同一版本；发布前所有包版本不一致时必须中止，不得带着版本漂移继续。

#### Scenario: 统一 bump

- **WHEN** 所有包版本为 0.1.0，用户选择 minor
- **THEN** 所有 workspace 包更新到 0.2.0

#### Scenario: 版本漂移

- **WHEN** 发布前存在两个不同的包版本
- **THEN** 预检失败，不修改任何文件

### Requirement: 版本范围选择

发布命令必须（MUST）在实际修改版本前让用户选择 patch、minor 或 major，并展示当前版本与目标版本；用户取消时不得产生任何变更。

#### Scenario: 选择 patch

- **WHEN** 当前版本为 0.1.0，用户选择 patch
- **THEN** 目标版本为 0.1.1，并在确认后应用

#### Scenario: 取消选择

- **WHEN** 用户在版本选择或确认阶段取消
- **THEN** 工作区、git 与 registry 均保持不变

### Requirement: registry 预检

发布命令必须（MUST）在任何写操作前检查一次当前版本 V 的 registry 状态，逐个查询 `private === false` 包；每个请求超时为 5 秒，超时、网络错误、401、403 或 5xx 必须立即中止且不修改任何文件。

#### Scenario: 当前版本已全部发布

- **WHEN** 当前版本 V 的所有可发布包都返回 200
- **THEN** 输出当前版本已完成，并要求选择新版本

#### Scenario: 当前版本部分发布

- **WHEN** 当前版本 V 中部分包返回 200、部分返回 404
- **THEN** 输出发布状态“继续发布”，只补 404 的包

#### Scenario: 当前版本全部未发布

- **WHEN** 当前版本 V 的所有可发布包都返回 404
- **THEN** 输出发布状态“待发布”，直接发布 V，不再 bump

#### Scenario: 请求超时

- **WHEN** 任一 registry 请求超过 5 秒
- **THEN** 立即停止后续查询，输出超时信息并保持工作区不变

### Requirement: 发布状态输出

registry 预检完成后必须（MUST）输出发布状态，状态枚举固定为 `待发布` 与 `继续发布`；当前版本已完成只作为预检结果，不作为发布状态。

#### Scenario: 待发布状态

- **WHEN** 目标版本没有任何包发布
- **THEN** 输出 `发布状态: 待发布`，并列出待发布包

#### Scenario: 继续发布状态

- **WHEN** 目标版本已有部分包发布
- **THEN** 输出 `发布状态: 继续发布`，并分别列出已发布与待发布包

### Requirement: 根 CHANGELOG

发布命令必须（MUST）只在仓库根目录维护一份 `CHANGELOG.md`，新版本段落写入文件顶部；不得在 `packages/*` 或 `apps/*` 下生成 CHANGELOG。

#### Scenario: 新版本 CHANGELOG

- **WHEN** 发布 0.1.1
- **THEN** 根 `CHANGELOG.md` 顶部出现 0.1.1 段落，子目录不产生 CHANGELOG

#### Scenario: 继续发布不重写

- **WHEN** 发布状态为继续发布
- **THEN** 不重新生成 CHANGELOG

### Requirement: 构建编排

发布命令必须（MUST）在版本更新后、commit/tag 之前通过 Turborepo 对每个包执行 `build`，输出每个包的构建状态与缓存命中情况，并按 workspace 依赖顺序构建。

#### Scenario: 构建成功

- **WHEN** 所有包构建成功
- **THEN** 输出每个包的 cache hit/miss 状态，并继续 CHANGELOG 与发布

#### Scenario: 构建失败

- **WHEN** 任一包构建失败
- **THEN** 恢复版本号，不生成 CHANGELOG、不 commit、不打 tag、不发布

### Requirement: 发布与续发

发布命令必须（MUST）只发布待发布包，使用 `pnpm -r publish --access public --no-git-checks` 并带显式 `--filter`；发布后必须逐包校验 registry，失败时输出已发布与未发布清单。

#### Scenario: 部分发布失败

- **WHEN** 部分包发布成功后另一个包失败
- **THEN** 输出已发布与未发布清单，并提示执行 `pnpm release --publish-only` 续发

#### Scenario: 全部已发布

- **WHEN** 目标版本的所有包都在 registry 上
- **THEN** 续发命令不再发布任何包，直接结束

#### Scenario: 目标版本已被占用

- **WHEN** 发布没有产生任何新包
- **THEN** 判定为失败并提示检查版本，不得报告成功

### Requirement: git 收尾

新版本发布必须（MUST）创建一个包含版本与 CHANGELOG 的 commit，并创建 `v<version>` tag；继续发布不得重复 commit 或 tag；发布成功后询问是否 push，默认不推送。

#### Scenario: 新版本收尾

- **WHEN** 全新发布成功
- **THEN** 产生一个 release commit 与 `v<version>` tag

#### Scenario: 继续发布

- **WHEN** 发布状态为继续发布
- **THEN** 不创建新的 commit 或 tag

#### Scenario: push 默认关闭

- **WHEN** 发布完成后用户未确认推送
- **THEN** 不执行 git push
