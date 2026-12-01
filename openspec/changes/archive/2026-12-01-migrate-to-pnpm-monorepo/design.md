# Design

## Context

当前仓库是单包结构：根 `package.json` 同时承担 npm 包、编辑器独立应用、构建与发布脚本三种角色；`src/` 同时包含编辑器内核、SDK 入口、独立应用页面与路由；`config/` 的 Vite 配置通过相对路径读取根 `package.json`；`.github/workflows/docs.yml` 构建编辑器独立应用并同时发布到 GitHub Pages、阿里云与日本服务器。约束：Node >= 22、pnpm 11.26（`packageManager` 不变）、GitHub Pages 从 `release` 分支部署、编辑器运行时依赖必须继续 external。

目标结构：

```text
.
├── apps/
│   └── playground/         # @rbs-ai/playground（private），SDK 演示应用，唯一部署产物
├── server/                 # 后端服务分类占位，当前无服务实现
│   ├── README.md
│   └── user/               # 预留用户服务，暂为空（README.md 占位）
├── packages/
│   └── editor/             # @rbs-ai/editor，编辑器源码 + 独立开发应用 + SDK
│       ├── config/         # vite.base.ts、vite.buildESM.ts、external 判定
│       ├── public/         # 示例 JSON、远程组件 demo
│       ├── src/            # 现有 src 原样迁移
│       ├── index.html
│       ├── vite.config.ts
│       └── tsconfig.json
├── docs/
├── scripts/                # 根级 git hook 与发布脚本
├── pnpm-workspace.yaml
└── package.json            # private workspace root
```

## Goals / Non-Goals

**Goals:**

- 用三类目录固定“可部署前端应用 / 可部署后端服务 / 公共包”的边界，且不改变编辑器内核与 SDK 运行时行为。
- 新增的 playground 以真实使用方的方式消费 `@rbs-ai/editor` 的构建产物，并成为唯一线上站点。
- 根命令在干净检出后即可完成安装、类型检查、SDK 构建与 playground 构建。

**Non-Goals:**

- 不重构编辑器内核、不拆分 `src/` 为独立的应用包与库包，`packages/editor` 继续保留独立开发应用。
- 不新增后端实现，`server/` 只放占位说明与空的 `server/user/` 目录。
- 不改 `RbsEngine` 的运行时 API、不调整编辑器功能。
- 不处理旧 npm 包 `react-big-screen` 的下架或 deprecate。

## Decisions

### 1. workspace 与包标识

- 根 `package.json`：`name: react-big-screen-monorepo`、`version: 0.1.0`、`private: true`，只保留共享工具链、git hook 与编排脚本。
- `packages/editor`：`name: @rbs-ai/editor`，统一版本 `0.1.0`，`private: false`，`module` / `types` / `files` 字段随目录迁移保持相对路径不变。
- `apps/playground`：`name: @rbs-ai/playground`、`private: true`、`version: 0.1.0`。
- `pnpm-workspace.yaml` 增加 `apps/*`、`server/*`、`packages/*`，保留现有 `allowBuilds`。
- `server/` 只放 `README.md`（说明分类与后续服务放置约定）与空的 `server/user/`，后者用 `README.md` 占位以保留空目录，不创建 `package.json`，不进入构建。

选择理由：包名显式表达归属；根包 private 避免误发布；`server/*` 预先纳入 workspace 便于后续服务直接落地；git 不跟踪空目录，因此 `server/user/` 用占位 README 保留。备选“根包继续叫 react-big-screen”会让旧 npm 包与仓库根混淆，放弃。

### 2. playground 消费构建产物，而非源码别名

- `apps/playground/package.json` 声明 `"@rbs-ai/editor": "workspace:*"`，代码中 `import { RbsEngine, EXAMPLE } from "@rbs-ai/editor"`、`import "@rbs-ai/editor/es/style.css"`。
- 不配置指向 `packages/editor/src` 的 Vite alias，也不在 playground 重复定义 `@` 别名或 less 注入。
- `build:playground` 固定为“先 `build:lib`，再 playground build”；`dev:playground` 同样先重建 SDK。
- playground 的 `types` 由 editor `build:lib` 产出的声明文件提供，因此编译/类型检查顺序必须是 editor 在前。

选择理由：真实使用方只会看到 `es/` + `types/` + `style.css`，用构建产物可以验证发布契约；源码别名会让样式、less 注入和类型解析偏离发布形态。代价是每次改 SDK 需重新构建，通过在根脚本中强制顺序缓解。

### 3. 编辑器包内部不做 app / lib 拆分

`src/`、`config/`、`public/`、`index.html`、`vite.config.ts`、`tsconfig.json`、`typings.d.ts` 通过 `git mv` 整体迁入 `packages/editor`；`src/export` 继续作为 SDK 入口。独立应用（`src/main.tsx`、`src/router`、`src/pages`）保留用于本地调试，但不再被部署工作流引用。

`config/vite.base.ts` 的 `root()` 与 `config/utils/index.ts` 对 `../../package.json` 的相对深度在迁移后恰好仍指向 `packages/editor/package.json`，无需改写；`vite.config.ts` 的 `manualChunks`、`define`、`base` 行为保持不变。

### 4. 根脚本与依赖归属

根脚本（保持旧命令的默认语义）：

| 根脚本 | 行为 |
| --- | --- |
| `pnpm dev` | 启动编辑器独立开发应用（11000），保持原有习惯 |
| `pnpm dev:playground` | 先 `build:lib`，再启动 playground（11001） |
| `pnpm build` | 构建编辑器独立应用（本地预览用） |
| `pnpm build:lib` | 构建 `@rbs-ai/editor` 的 ESM SDK |
| `pnpm build:playground` | `build:lib` → 构建 playground，产物 `apps/playground/dist` |
| `pnpm typecheck` | `build:lib`（含 editor `tsc -b`）→ playground `tsc` → 根 scripts `tsc` |
| `pnpm lint` / `pnpm test` | 保持根级 eslint / vitest |
| `pnpm publish-npm` | 校验登录 → `build:lib` → 执行发布脚本 |
| `pnpm commit` / `pnpm preview` | 保持原语义 |

删除 `build:github-page`（其职责由 `build:playground` 取代），避免两套部署入口。

依赖归属：

- editor：现有 `dependencies` 全部保留；构建所需 `vite`、`@vitejs/plugin-react`、`vite-plugin-*`、`rimraf`、`cross-env`、`dayjs`、`typescript`、`@types/*` 放入 `packages/editor`。
- playground：`react`、`react-dom`、`antd`、`@rbs-ai/editor` 为 dependencies；`vite`、`@vitejs/plugin-react`、`typescript`、`@types/react`、`@types/react-dom` 为 devDependencies。React 与 antd 版本与 editor 保持一致，确保 pnpm 解析到同一实例。
- 根：husky、lint-staged、prettier、eslint 全家桶、commitlint / commitizen、vitest、tsx、typescript、`@types/node`。根 `tsconfig.json` 改为只检查根 `scripts/`（Node 环境），不再包含 `src`。

选择理由：pnpm 的严格依赖解析要求“谁使用谁声明”，子包单独执行脚本时不能依赖根偶然暴露的 bin；根只承担跨包工具与编排。

### 5. playground 的引擎生命周期

playground 是单页应用，不引入路由，布局为“playground 顶部模式/示例操作栏 + 下方全屏宿主”。

- 状态：`mode: "edit" | "preview"`、`exampleKey`、`jsonRef`。
- 每次 `mode` 或 `exampleKey` 变化都销毁旧 `RbsEngine` 并新建实例：预览模式在 `importJSON` 前调用 `enablePreview()`，因为该 API 只对首次导入生效。
- 编辑器工具栏的 `startPreview` 事件里先 `exportJSON()` 保存当前 JSON，再切换到 preview；从 preview 返回 edit 时用同一份 JSON 重建引擎。
- 切换示例时用 SDK 导出的 `EXAMPLE` 重新载入并更新 `jsonRef`。
- playground 不使用 `React.StrictMode`，避免开发态双挂载与异步 `destroy` 竞争。
- 不使用 `vite-plugin-html`、`public/` 与 hash 路由，`base: "./"` 保证 GitHub Pages 子路径下资源可用。

### 6. 仅 GitHub Pages 部署

- 保留 `.github/workflows/docs.yml` 的触发条件（`release` push / PR / `workflow_dispatch`）与 Pages 权限。
- 构建步骤改为 `pnpm build:playground`，上传目录改为 `apps/playground/dist`，删除两个 `easingthemes/ssh-deploy` 步骤及 `REMOTE_*` secrets 引用。
- PR 只构建不部署，沿用现有 `if` 条件。
- 线上地址仍是 `https://tangjiahui-cn.github.io/react-big-screen/`，站点内容由 playground 提供。

### 7. 发布流程

- 发布脚本保留在根 `scripts/`，由根 `publish-npm` 调用；脚本在 `packages/editor` 内执行版本号、`npm publish`，在根目录生成 `CHANGELOG.md` 与 git tag/commit，保持变更日志只有一份。
- scoped 包必须使用 `npm publish --access public`，否则 `@rbs-ai` scope 默认 restricted 会发布失败。
- `packages/editor` 增加包内 `README.md` 作为 npm 页面（安装、import、样式与 GitHub 链接）；根 README 继续作为 GitHub 门面与完整文档，二者只共享必要入口信息，详细内容仍以根 README 为准。
- npm scope `@rbs-ai` 的创建与登录属于发布前置条件，不在代码迁移范围内。

### 8. 工具链与忽略清单

- `.husky/pre-commit` 从 `npx tsc -b` 改为 `pnpm typecheck`；`commit-msg` 保持不变。
- `.gitignore`：把 `/es`、`/types`、`/umd`、`/cjs` 改为 `packages/editor/` 下的对应路径，补充 `apps/playground/dist`（`dist` 规则已覆盖）与 `*.tsbuildinfo`。
- `.eslintignore`、`.prettierignore` 中的 `/public/` 改为 `packages/editor/public/`，补充 `es`、`types`、`dist`。
- `vitest.config.mts` 保持在根，继续只覆盖根 `scripts/**/*.test.ts`。
- 根 `.eslintrc.js`、`.prettierrc`、`.czrc`、`commitlint.config.js` 保持根级共享。

### 9. 文档同步

- 根 `README.md` / `README.en.md`：安装名、import 名、样式路径、目录结构、命令表、在线 demo 说明。
- `AGENTS.md`：仓库结构、常用命令、测试路径、架构文档路径。
- `docs/architecture.md`：把 `src/` 相关路径表述改为 `packages/editor/src/`。
- `CHANGELOG` 不预先修改，由发布流程生成。

## Risks / Trade-offs

- **包名变更是破坏性变更** → 运行时 API 不变；README 明确旧包名到新包名的迁移；发布新包后再评估旧包的 deprecate。
- **npm scope 无权限导致发布失败** → 发布脚本加 `--access public`；把 scope 归属与登录列为发布前置条件，不放进自动流程。
- **playground 依赖构建产物，容易出现“改了 SDK 没生效”** → `dev:playground` / `build:playground` / `typecheck` 都强制先构建 editor；README 写明不要直接在 playground 里引用源码。
- **类型检查前置构建，pre-commit 变慢** → 接受；editor 的 `tsc -b` 有增量缓存，SDK 构建只在提交时多一次。
- **旧线上深链接失效**（如 `#/create?example=...`） → 线上改为 playground 单页；同步更新 README 中的示例链接，旧书签不再保证可用。
- **React / antd 双实例** → playground 与 editor 声明相同版本；CI 中 playground 构建通过即可发现重复实例导致的运行时问题。
- **`server/*` 暂无包** → workspace glob 允许空匹配；等有服务时直接新建包，不需要再改 workspace 配置。
- **根 eslint 仍只覆盖 `.js`** → 维持现状，不在本次改变 lint 语义；`.ts/.tsx` 继续由 lint-staged 显式路径检查。

## Migration Plan

1. 用 `git mv` 把 `src`、`config`、`public`、`index.html`、`typings.d.ts`、`vite.config.ts`、`tsconfig.json` 移入 `packages/editor`，并让根发布脚本改为操作 `packages/editor`。
2. 拆分 `package.json`：根保留共享工具与编排脚本；editor 持有原依赖与构建脚本；新建 playground 包。
3. 新增 playground 源码与 Vite 配置，先验证 `build:lib` → `build:playground` 链路。
4. 更新 workspace、忽略清单、husky、根 tsconfig 与 vitest 配置。
5. 更新 GitHub Actions 为仅 Pages 部署，删除远程服务器步骤。
6. 更新 README / README.en / AGENTS.md / architecture，补包内 README。
7. 删除根级旧构建产物（`es/`、`types/`、`dist/`）后重新 `pnpm install` 生成 lockfile，执行验证：`pnpm typecheck`、`pnpm build:lib`、`pnpm build:playground`、`pnpm test`、`pnpm lint`，并本地启动 `pnpm dev` 与 `pnpm dev:playground`。
8. 回滚策略：本次迁移集中在一个提交内，回滚即 revert；无数据或线上状态迁移，旧 npm 包不受影响。

## Open Questions

- 旧 npm 包 `react-big-screen` 何时 deprecate、是否发布迁移提示，可等新包首个版本上线后再定。
