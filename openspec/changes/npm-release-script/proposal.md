# Proposal

## Why

当前发布入口 `pnpm publish-npm` 绑定单个 `packages/editor`：版本号只在 editor 内 bump，CHANGELOG 由旧脚本生成，发布前不检查 registry 状态，部分包发布失败后也没有续发路径。随着 workspace 包增多，需要一个在根目录统一执行、主子包版本锁步、可恢复的发布命令。

## What Changes

- 根 `package.json` 新增 `release` 命令（`tsx scripts/release.ts`），移除 `publish-npm`。
- 发布范围改为所有 workspace 包中 `private === false` 的包；当前只有 `@rbs-ai/editor`，root 与 `@rbs-ai/playground` 仍为 private。
- 版本锁步：每次发布把所有 workspace 包（含 private）更新到同一版本，版本由交互选择 patch/minor/major 得到。
- 发布前只检查一次当前版本 V 的 registry 状态（每个请求 5s 超时），输出 `待发布` / `继续发布`；部分已发布时只补未发布包。
- CHANGELOG 固定生成在仓库根目录 `CHANGELOG.md`，不生成子包 CHANGELOG。
- 构建统一走 `turbo run build`；每个包的 `build` 定义为发布产物构建，editor 独立应用改为 `build:app`；构建失败恢复版本号。
- 发布使用 `pnpm -r publish --filter ... --access public --no-git-checks`，通过 `--report-summary` 检测“没有新包被发布”，发布后逐包校验 registry。
- 删除 `scripts/publish.sh` 与 `scripts/checkLogin.sh`，新增 `scripts/release.ts` 与 `scripts/release.test.ts`。
- 文档同步：`AGENTS.md` 的发布命令、`docs/git-commit.md` 中发布流程说明。

## Capabilities

### New Capabilities

- `release`: 定义一键发布命令、主子包锁步版本、根 CHANGELOG、registry 预检与续发、Turborepo 构建编排与失败恢复。

### Modified Capabilities

- `editor-sdk`: 发布范围从“在 packages/editor 内只发布 editor”改为“根命令发布所有 `private === false` 包”；`build` 改为 SDK 构建，独立应用改用 `build:app`。
- `workspace-layout`: 根命令编排新增 `release`，构建任务统一由 Turborepo 编排，`pnpm build` 仍构建编辑器独立应用。

## Impact

- 代码：`scripts/release.ts`（新增）、`scripts/release.test.ts`（新增）、`scripts/publish.sh`（删除）、`scripts/checkLogin.sh`（删除）、根 `package.json`、`packages/editor/package.json`、`apps/playground/package.json`、`turbo.json`（新增）、`.gitignore`、`pnpm-lock.yaml`。
- 依赖：新增 `turbo`（devDependency）；复用 `inquirer`、`tsx`、`conventional-changelog-cli`。
- 文档：`AGENTS.md`、`docs/git-commit.md`。
- 行为：发布从单包脚本变为根级锁步发布；`pnpm release` 可续发；不再 `npm unpublish`；发布成功后询问是否 push，默认不推送。
