# Proposal

## Why

当前发布入口 `pnpm publish-npm` 绑定单个 `packages/editor`：版本号只在 editor 内 bump，CHANGELOG 由旧脚本生成，发布前不检查远程版本，发布结果也无法按子包汇总。npm 的 stage 阶段会让 registry 暂时查不到已发布版本，因此发布流程不能依赖 registry 判断成功。随着 workspace 包增多，需要一个在根目录统一执行、主子包版本锁步、每次发布新版本的发布命令。

## What Changes

- 根 `package.json` 新增 `release` 命令（`tsx scripts/release.ts`），移除 `publish-npm`。
- 发布范围改为所有 workspace 包中 `private === false` 的包；当前只有 `@rbs-ai/editor`，root 与 `@rbs-ai/playground` 仍为 private。
- 版本锁步：每次发布把所有 workspace 包（含 private）更新到同一版本，版本由交互选择 patch/minor/major 得到。
- 发布前只检查每个可发布包的远程 latest（每个请求 5s 超时）；latest 不低于目标版本或查询失败时中止，不检查当前版本是否已发布。
- CHANGELOG 固定生成在仓库根目录 `CHANGELOG.md`，不生成子包 CHANGELOG。
- 构建统一走 `turbo run build`；每个包的 `build` 定义为发布产物构建，editor 独立应用改为 `build:app`；构建失败恢复版本号。
- 按依赖顺序逐个执行 `pnpm --filter <pkg> publish --access public --no-git-checks`；npm 返回成功即视为该包发布成功，不查询 registry 判断结果。
- 发布完成后打印每个子包结果，并在末尾输出 `v<version>：全部发布成功` 或 `v<version>：发布成功 <N> 个，失败 <M> 个`；发布失败不重试、不续发、不回滚 commit/tag，由用户在下一次发版解决。
- 删除 `scripts/publish.sh` 与 `scripts/checkLogin.sh`，新增 `scripts/release.ts` 与 `scripts/release.test.ts`。
- 文档同步：`AGENTS.md` 的发布命令、`docs/git-commit.md` 中发布流程说明。

## Capabilities

### New Capabilities

- `release`: 定义一键发布命令、每次发布新版本、主子包锁步、根 CHANGELOG、远程 latest 冲突检查、Turborepo 构建编排、逐包发布与结果汇总。

### Modified Capabilities

- `editor-sdk`: 发布范围从“在 packages/editor 内只发布 editor”改为“根命令发布所有 `private === false` 包”；`build` 改为 SDK 构建，独立应用改用 `build:app`。
- `workspace-layout`: 根命令编排新增 `release`，构建任务统一由 Turborepo 编排，`pnpm build` 仍构建编辑器独立应用。

## Impact

- 代码：`scripts/release.ts`（新增）、`scripts/release.test.ts`（新增）、`scripts/publish.sh`（删除）、`scripts/checkLogin.sh`（删除）、根 `package.json`、`packages/editor/package.json`、`apps/playground/package.json`、`turbo.json`（新增）、`.gitignore`、`pnpm-lock.yaml`。
- 依赖：新增 `turbo`（devDependency）；复用 `inquirer`、`tsx`、`conventional-changelog-cli`。
- 文档：`AGENTS.md`、`docs/git-commit.md`。
- 行为：发布从单包脚本变为根级锁步发布；每次发布一个新版本；不提供续发；不再 `npm unpublish`；发布成功后询问是否 push，默认不推送。
