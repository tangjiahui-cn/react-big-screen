# Tasks

## 1. 构建工具链

- [x] 1.1 添加 `turbo` 到根 devDependencies，新增 `turbo.json` 的 `build` 任务（`dependsOn: ["^build"]`，`outputs: ["es/**", "types/**", "dist/**"]`），`.gitignore` 增加 `.turbo`；执行 `pnpm install` 与 `pnpm exec turbo --version` 验证安装
- [x] 1.2 执行 `pnpm exec turbo run build --dry=json`，确认 scope 只包含 editor 与 playground，不包含根包与 `server/`

## 2. 构建脚本

- [x] 2.1 调整 `packages/editor/package.json`：`build` 指向 `pnpm build:lib`，新增 `build:app`（原 `build`），`build:analyzer` 改用 `build:app`；执行 `pnpm --filter @rbs-ai/editor build` 验证生成 `es/index.mjs` 与 `types`，执行 `build:app` 验证生成 `dist`
- [x] 2.2 调整根 `build` 为 editor 的 `build:app`；执行 `pnpm build` 验证仍生成编辑器独立应用 `dist`，不要求先生成 SDK
- [x] 2.3 保持 playground `build` 不变；执行 `pnpm build:playground` 与 `pnpm exec turbo run build`，验证 editor SDK 先于 playground 构建并输出每包 cache 状态；同步更新 `AGENTS.md` 中 `pnpm build` 的描述，grep 核对无旧命令残留

## 3. 发布脚本

- [x] 3.1 新增 `scripts/release.ts` 的 CLI 骨架：`--dry-run`、`--bump`、`--yes` 参数解析，`inquirer` 选择 patch/minor/major；不再提供 `--publish-only`；执行 `pnpm exec tsx scripts/release.ts --help` 与 `--dry-run --bump patch` 验证参数行为
- [x] 3.2 实现版本计算与锁步预检：`computeNextVersion`、`compareVersions`、所有包版本相等校验；在 `scripts/release.test.ts` 覆盖 patch/minor/major、版本比较、版本漂移、非法版本，执行 `pnpm test scripts/release.test.ts` 通过
- [x] 3.3 实现包发现与可发布过滤：`pnpm ls -r --depth -1 --json` 取路径，读原始 `package.json`，仅 `private === false`，同时读取 `dependencies`/`optionalDependencies`/`peerDependencies` 供发布排序；测试覆盖 private 字段、缺省字段、依赖提取，执行 `pnpm test` 通过
- [x] 3.4 实现远程 latest 客户端：`npm config get registry`、scoped 名编码、`AbortSignal.timeout(5000)`、200/404/未知状态；测试覆盖 200、404、超时、401/403/5xx，执行 `pnpm test` 通过
- [x] 3.5 实现远程冲突判断：`latest < target` 继续，`latest >= target` 中止，404 继续，超时/未知中止；测试覆盖对应分支，执行 `pnpm test` 通过
- [x] 3.6 实现版本写入与失败恢复：`pnpm version -r <next>`、bump 后校验一致、build/changelog/commit 失败恢复 `package.json` 与 `CHANGELOG.md`；通过注入 exec 的测试验证恢复路径，执行 `pnpm test` 通过
- [x] 3.7 实现根 CHANGELOG：`conventional-changelog -p angular -k packages/editor/package.json -u -r 0 -i CHANGELOG.md -s`，固定根路径；测试参数与路径，执行 `pnpm test` 通过
- [x] 3.8 实现逐包发布：按依赖顺序执行 `pnpm --filter <pkg> publish --access public --no-git-checks`，npm 返回成功即该包成功，不查询 registry；测试发布参数与依赖排序，执行 `pnpm test` 通过
- [x] 3.9 实现发布结果输出：打印每个子包结果，并汇总为 `v<version>：全部发布成功` 或 `v<version>：发布成功 <N> 个，失败 <M> 个`；测试格式化与汇总，执行 `pnpm test` 通过
- [x] 3.10 实现失败处理：发布失败保留 commit/tag，不重试、不续发、不回滚，进程非 0；测试汇总与错误结果，执行 `pnpm test` 通过

## 4. 入口与文档

- [x] 4.1 根 `package.json` 增加 `release`（`tsx scripts/release.ts`），移除 `publish-npm`；删除 `scripts/publish.sh`、`scripts/checkLogin.sh`；执行 `pnpm release --dry-run` 通过，并用 grep 确认没有残留引用
- [x] 4.2 更新 `AGENTS.md` 命令表（`pnpm release`）与 `docs/git-commit.md` 的发布流程说明；执行 `pnpm typecheck` 与 `pnpm test` 验证改动
- [x] 4.3 全量验证：`pnpm test`、`pnpm typecheck`、`pnpm release --dry-run --bump patch` 通过，dry-run 前后工作区无新增变化

## Workflow follow-up

- 首次真实发布前，确认是否补 `v0.1.0` tag（一次性操作）。
- 真实发布 `pnpm release` 后，核对每个子包结果、根 CHANGELOG 与 `v<version>` tag。
- 满足评审要求后归档变更。
