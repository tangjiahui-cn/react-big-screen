# release Specification

## Purpose
定义在仓库根目录执行的一键发布能力：每次发布一个新版本，主子包锁步，构建走 Turborepo，CHANGELOG 固定在根目录，发布前只检查远程版本冲突，逐包发布并输出结果。

## Requirements

### Requirement: 一键发布入口

根 `package.json` 必须（MUST）提供 `release` 命令，执行后完成预检、版本选择、构建、CHANGELOG、commit/tag 与发布，调用方不需要再手动执行其中任一步骤。

#### Scenario: 执行发布命令

- **WHEN** 在仓库根目录执行 `pnpm release`
- **THEN** 命令按预检、版本选择、远程冲突检查、构建、CHANGELOG、commit/tag、发布、结果汇总的顺序执行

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

### Requirement: 远程版本冲突检查

发布命令必须（MUST）在修改版本前逐个查询可发布包在 registry 上的 latest，只有 latest 低于目标版本时才继续；latest 不低于目标版本或查询失败时必须中止。每个请求超时为 5 秒，不检查当前版本是否已发布，不提供续发。

#### Scenario: 远程版本低于目标

- **WHEN** 远程 latest 为 0.1.0，目标版本为 0.1.1
- **THEN** 继续发布

#### Scenario: 远程版本不低于目标

- **WHEN** 远程 latest 大于或等于目标版本
- **THEN** 中止发布，不修改任何文件

#### Scenario: 远程包不存在

- **WHEN** registry 返回 404
- **THEN** 视为没有冲突，继续发布

#### Scenario: 查询超时或失败

- **WHEN** 任一 latest 查询超过 5 秒或返回未知状态
- **THEN** 中止发布，不修改任何文件

### Requirement: 根 CHANGELOG

发布命令必须（MUST）只在仓库根目录维护一份 `CHANGELOG.md`，新版本段落写入文件顶部；不得在 `packages/*` 或 `apps/*` 下生成 CHANGELOG。

#### Scenario: 新版本 CHANGELOG

- **WHEN** 发布 0.1.1
- **THEN** 根 `CHANGELOG.md` 顶部出现 0.1.1 段落，子目录不产生 CHANGELOG

### Requirement: 构建编排

发布命令必须（MUST）在版本更新后、commit/tag 之前通过 Turborepo 对每个包执行 `build`，输出每个包的构建状态与缓存命中情况，并按 workspace 依赖顺序构建。

#### Scenario: 构建成功

- **WHEN** 所有包构建成功
- **THEN** 输出每个包的 cache hit/miss 状态，并继续 CHANGELOG 与发布

#### Scenario: 构建失败

- **WHEN** 任一包构建失败
- **THEN** 恢复版本号，不生成 CHANGELOG、不 commit、不打 tag、不发布

### Requirement: 逐包发布

发布命令必须（MUST）按 workspace 依赖顺序逐个发布可发布包，npm publish 返回成功即视为该包发布成功，不查询 registry 判断发布结果。

#### Scenario: 全部成功

- **WHEN** 每个包的 npm publish 都返回 0
- **THEN** 所有包记录为发布成功

#### Scenario: 部分失败

- **WHEN** 某个包的 npm publish 返回非 0
- **THEN** 记录该包失败，继续发布其余包，并保留已创建的错误信息

### Requirement: 发布结果汇总

发布完成后必须（MUST）打印每个子包的发布结果，并在末尾输出总结：全部成功为 `v<version>：全部发布成功`，否则为 `v<version>：发布成功 <N> 个，失败 <M> 个`；存在失败时进程以非 0 退出。

#### Scenario: 全部成功

- **WHEN** 所有包发布成功
- **THEN** 末尾输出 `v<version>：全部发布成功`

#### Scenario: 部分失败

- **WHEN** 部分包发布失败
- **THEN** 打印每个包的结果，末尾输出 `v<version>：发布成功 <N> 个，失败 <M> 个`，并以非 0 退出

### Requirement: 发布失败处理

发布命令必须（MUST）不在发布失败后自动重试、续发或回滚已创建的 commit/tag；错误由用户排查，并在下一次发布新版本时解决。

#### Scenario: 发布失败

- **WHEN** 某个包发布失败
- **THEN** 保留当前版本、commit 与 tag，输出结果并退出非 0，不提示续发

#### Scenario: 下一次发布

- **WHEN** 用户修复问题后再次执行 `pnpm release`
- **THEN** 基于当前版本 bump 到下一个新版本，不复用上一次失败的版本

### Requirement: git 收尾

新版本发布必须（MUST）创建一个包含版本与 CHANGELOG 的 commit，并创建 `v<version>` tag；发布成功后询问是否 push，默认推送。

#### Scenario: 新版本收尾

- **WHEN** 发布成功
- **THEN** 产生一个 release commit 与 `v<version>` tag

#### Scenario: push 默认开启

- **WHEN** 发布完成后用户直接确认
- **THEN** 推送 commit 和 tag 到 origin

#### Scenario: 取消推送

- **WHEN** 用户选择不推送
- **THEN** 不执行 git push
