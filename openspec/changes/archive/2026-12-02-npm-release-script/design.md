# Design

## Context

现状发布链路是 `pnpm publish-npm` → `scripts/checkLogin.sh` → `pnpm build:lib` → `scripts/publish.sh`。`publish.sh` 只处理 `packages/editor`，默认 patch，用 `git commit -am` 提交全部改动，先打 tag 再生成 CHANGELOG，发布前先 `npm unpublish`，push 被注释掉。

workspace 当前有三个包：root（private）、`@rbs-ai/playground`（private）、`@rbs-ai/editor`（`private: false`），版本同为 0.1.0。npm 上 editor 已有 0.1.0；本地 tag 到 `v0.0.30`，远端 tag 到 `v0.0.29`，两边都没有 `v0.1.0`。

构建约束：`packages/editor/config/vite.base.ts` 把 `pkg.version` 注入 `VERSION`，ESM 构建继承该配置，因此版本 bump 必须发生在构建之前。

工具约束：`conventional-changelog-cli` v5 支持 `-k`（指定 package.json）与 `-u`（在打 tag 前输出未发布段落）；`pnpm version -r <version>` 可一次锁步更新所有 workspace 包，递归模式不创建 commit/tag。npm 的 stage 阶段会让 registry 查询不到已发布版本，因此不再用 registry 判断发布结果。仓库只有 `scripts/` 有 vitest 覆盖，`tsx` 与 `inquirer@8` 已是依赖。

## Goals / Non-Goals

**Goals:**

- 根目录一条 `pnpm release` 完成预检、版本选择、远程冲突检查、构建、CHANGELOG、commit/tag、逐包发布与结果汇总。
- 每次发布都是新版本，忽略过去失败或处于 stage 的版本。
- 主子包版本锁步，只发布 `private === false` 的包。
- 构建由 Turborepo 编排，输出每个包的构建状态与缓存命中。
- 发布后打印每个子包结果与总结，失败由用户在下一次发版解决。

**Non-Goals:**

- 不引入各包独立版本或 changesets。
- 不把 private 包改为可发布。
- 不自动 push，不自动部署 GitHub Pages。
- 不改 CHANGELOG 的 angular preset，不生成子包 CHANGELOG。
- 不恢复 `npm unpublish`。
- 不检查当前版本是否已发布，不提供续发或 `--publish-only`。
- 不查询 registry 判断发布结果。

## Decisions

### 1. 用 TypeScript 脚本替代 shell

新增 `scripts/release.ts`，由 `tsx` 执行。版本计算、包发现、registry 查询、CHANGELOG 参数都拆成纯函数，配 `scripts/release.test.ts`，符合现有 `scripts/**/*.test.ts` 的测试约定。`inquirer@8`、`tsx`、`conventional-changelog-cli` 均为现有依赖。

备选：继续扩展 `publish.sh`。放弃原因是交互选择、semver 计算、HTTP 状态区分和可测试性在 shell 中都更差。

### 2. 可发布包严格按 `private === false`

用 `pnpm ls -r --depth -1 --json` 取 workspace 包路径，再读每个包原始 `package.json`，只有 `private === false` 进入发布清单。`private` 为 `true` 或缺失都不发布。

发布时使用 `pnpm -r publish --access public --no-git-checks`，并为每个待发布包附显式 `--filter`。不能直接全量 `pnpm -r publish`：pnpm 的默认语义是 `private !== true` 就发布，缺省字段会被它发出去，与定义冲突。

备选：只按 pnpm 默认语义发布。放弃原因是无法表达“显式 `private: false` 才发布”。

### 3. 锁步版本

发布前校验所有 workspace 包版本相等；不相等直接失败。版本变化使用 `pnpm version -r <next>` 一次写入所有包（含 private），保证主子包一致。只产生一个 tag 和一份根 CHANGELOG。

备选：各包独立版本。放弃原因是用户明确要求主子包版本一致，且单一 CHANGELOG 无法表达多版本。

### 4. 只检查远程 latest 冲突

每次发布都计算一个高于当前版本的新版本 N。在修改版本前，对每个可发布包查询 `GET <registry>/<encoded-name>/latest`：

- latest 小于 N：继续。
- latest 大于或等于 N：中止，提示远程版本冲突。
- 404：视为远程没有该包，继续。
- 401/403/5xx/网络错误/超时：中止，不修改任何文件。

每个请求 5 秒超时，顺序查询，任一失败立即停止，不自动重试。registry 地址取 `npm config get registry`；scoped 包名编码 `/` 为 `%2F`。

不检查当前版本是否已发布，也不检查目标版本是否存在。npm 的 stage 阶段会让目标版本在 registry 上暂时不可见，这类冲突留给 npm publish 自己报错，由用户在下一次发版解决。

备选：继续检查当前版本与目标版本的 200/404。放弃原因是 stage 阶段会误判为未发布，导致错误的“续发”流程。

### 6. 根 CHANGELOG

固定使用根目录 `CHANGELOG.md`，命令为：

```sh
conventional-changelog -p angular -k packages/editor/package.json -u -r 0 -i CHANGELOG.md -s
```

`-k` 让版本号取 editor 的 package.json 而不是根包；`-u` 在尚未打 tag 时也输出新版本段落；`-r 0` 与现有 CHANGELOG 的全量重生成方式一致。

备选：在 `packages/editor` 内生成 CHANGELOG。放弃原因是与“根目录单份”的要求冲突。

### 7. 构建统一走 Turborepo

引入 `turbo` 作为 devDependency，`turbo.json` 定义 `build` 任务：

```json
{
  "tasks": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": ["es/**", "types/**", "dist/**"]
    }
  }
}
```

包的 `build` 统一表示发布产物构建：

- `packages/editor`：`build` 指向 `build:lib`（SDK 的 `es/` + `types/`）；独立应用改为 `build:app`。
- `apps/playground`：`build` 保持站点构建，依赖 editor 的 `build`。
- 根 `build` 改为指向 editor 的 `build:app`，保持 `pnpm build` 仍构建独立应用。

发布脚本在 bump 之后、CHANGELOG 之前执行 `turbo run build`。放在 bump 后的原因是 `VERSION` 在构建时注入；在 bump 前构建会产出旧版本号，且 bump 后还要再构建一遍。

说明：这里引入的是 Turborepo（`turbo`），负责 monorepo 任务编排与缓存；Turbopack 是 Next.js 的打包器，不用于该场景。

备选：新增 `release-build` 任务名。放弃原因是各包已有 `build`，直接把 `build` 定义为发布产物构建，任务名更少。

### 8. 逐包发布与结果汇总

- 待发布集合就是本次全部 `private === false` 的包。
- 按 workspace 依赖顺序逐个执行 `pnpm --filter <pkg> publish --access public --no-git-checks`。
- npm publish 返回成功即视为该包发布成功，不查询 registry；stage 阶段不可见不影响判定。
- 某个包失败时记录错误并继续发布其余包，最后统一打印每包结果。
- 汇总格式：全部成功为 `v<version>：全部发布成功`，否则为 `v<version>：发布成功 <N> 个，失败 <M> 个`；有失败时进程非 0 退出。
- 不提供续发、不自动重试、不回滚已创建的 commit/tag。

备选：`pnpm -r publish` 一次性发布。放弃原因是失败时会中断，无法得到每个子包的结果，也无法保证全部结果都打印。

### 9. git 收尾

新版本顺序：preflight → 选择版本 → 远程冲突检查 → bump → `turbo run build` → CHANGELOG → `git add -A` → commit `docs(.): publish version X` → tag `vX` → 逐包 publish → 结果汇总 → 询问 push。

push 默认执行；用户选择不推送时跳过，`--yes` 使用默认值直接推送。提交前工作区必须干净；不再使用 `git commit -am`。

### 10. 失败处理

- 预检失败：不修改任何文件。
- bump/build/CHANGELOG 失败：恢复本次修改的 `package.json` 与 `CHANGELOG.md`，不 commit/tag/publish。
- commit 失败：恢复工作区。
- tag 失败：保留 commit，提示手动补 tag，不自动改写历史。
- publish 失败：保留版本、commit 与 tag；打印所有子包结果并退出非 0；不重试、不续发、不回滚。
- 下一次发布：基于当前版本继续 bump 到新版本，忽略上一次失败的版本。

## Risks / Trade-offs

- stage 阶段 registry 不可见，发布结果只能以 npm publish 退出码为准；实际 registry 状态由用户自行确认。
- 逐包发布时某个依赖失败，后续依赖它的包也可能失败；结果会按实际退出码分别记录。
- 远程 latest 检查只能发现 latest 不低于目标版本的情况；目标版本已存在于 stage 或非 latest 版本时，交给 npm publish 报错。
- 版本锁步导致每次发布所有 `package.json` 都变化，Turborepo 在全新发布时必然 cache miss；缓存主要加速重试和未受影响的构建。
- angular preset 只收 feat/fix/perf/revert，`refactor:`/`docs:`/`build:` 不会进入 CHANGELOG；保持现有历史风格，接受 monorepo 重构不出现在日志中。
- 发布失败后不回滚 commit/tag，也不 unpublish；已发布包有问题只能 deprecate 并发新 patch。
- `git commit` 会触发 pre-commit 的 `pnpm typecheck`，导致 bump 后再构建一次；接受这次重复，不跳过 hook。
- 当前缺少 `v0.1.0` tag，首次发布时 0.1.0 之后的提交会并入下一版 CHANGELOG；这是一次性运维问题，不影响脚本实现。

## Migration Plan

1. 安装 `turbo`，新增 `turbo.json`，`.gitignore` 增加 `.turbo`。
2. 调整 editor 的 `build`/`build:app`/`build:analyzer` 与根 `build`。
3. 新增 `scripts/release.ts` 与测试，删除 `publish.sh`、`checkLogin.sh`，调整根 `package.json`。
4. 同步 `AGENTS.md` 与 `docs/git-commit.md`。
5. 验证 `pnpm typecheck`、`pnpm test`、`pnpm release --dry-run`。
6. 执行首次真实发布；如需补齐 `v0.1.0` tag，在该步骤前一次性处理。

## Open Questions

- 是否补 `v0.1.0` tag，属于一次性仓库操作，不改变本设计或任务拆分。
