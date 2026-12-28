# AGENTS.md

React-Big-Screen 是一个从0到1设计的 React 可视化编辑器。

## 硬性规则

- 当修改此文件（AGENTS.md 或 CLAUDE.md）时，必须要用户确认可以后才允许。
- 新增、删除或移动 `packages/*`、`apps/*`、`server/*`、`docs/*` 下的包或目录时，必须在同一次变更中同步更新本文件「仓库结构」段落（修改本文件前先取得用户确认）。
- 执行任何操作前，必须读取并遵循 [docs/principles.md](docs/principles.md)。
- 写会落地的代码或注释（含回复中的代码块）前，必须读取并遵循 [docs/code-comment.md](docs/code-comment.md)。
- 开发或修改 Web（React）应用时，必须遵循 [docs/web.md](docs/web.md) 的组件与 hooks 目录规范。
- 修改 `/packages/editor/src` 目录前，必须读取 [docs/architecture.md](docs/architecture.md)。
- 修改 `conversation` / `turn` / `step` / `message` 的字段、类型、索引、外键或写入规则时，必须同步更新 [docs/design/conversation-schema.md](docs/design/conversation-schema.md)。

## 仓库结构

```
packages/
  agent-protocol/      @rbs-ai/agent-protocol：前后端共享的流式事件类型
  editor/              @rbs-ai/editor：编辑器源码、独立开发应用与 SDK
    src/
      engine/          编辑器内核：三层模型（Component / ComponentNode / Instance）、全局 store、
                       hooks、内置组件注册（built-in/）
      export/          SDK 出口：RbsEngine 类、RenderEditor（编辑态）与 RenderPreview（预览态）
      pages/           编辑器外壳 UI（Header / Menu / Attributes / Editor / Footer）与独立预览页
      packages/        编辑器能力插件（非组件包）：拖拽、历史记录、快捷键、右键菜单、请求、无限画布等
      components/      通用 UI 组件（属性面板表单控件、图表容器等）
      hooks/           通用 React hooks，无内核依赖（引擎内核的 hooks 在 engine/hooks/）
      i18n/            国际化（zh / en），语言配置随 JSON 持久化
      router/          Hash 路由
      utils/           工具函数（模块加载、下载、路由、示例 JSON 等）
      static/          内置组件图标（仅 PNG，无代码）
      common-module.ts
                       公共模块：React / ReactDOM / antd 的预置引用，改动影响打包体积
    config/            构建配置：vite.base.ts、vite.buildESM.ts、external 依赖判定
    public/            示例 JSON（example/）与远程组件示例（demo.umd.js / demo.amd.js）
    index.html
    vite.config.ts
    tsconfig.json
apps/
  playground/          @rbs-ai/playground：挂载 editor SDK 的演示应用，唯一线上部署产物
server/
  api/                 @rbs-ai/api：NestJS 后端服务，task、SSE、对话四表与自检接口
docs/                  存放架构、Agent 原则、注释规则与 git 提交规范
scripts/               根级 git 钩子与发布脚本
openspec/              OpenSpec 规格与变更
```

注意：`packages/editor/src/packages/` 与 `packages/editor/src/engine/built-in/` 是两个不同的概念。前者是编辑器自身的能力插件，后者才是可注册进编辑器的**组件**（组件包）。

## 常用命令

```sh
pnpm install            # 安装依赖（Node >=22，pnpm 11.26）
pnpm dev                # 启动编辑器开发服务器，默认 http://localhost:11000
pnpm dev:playground     # 构建 SDK 后启动 playground，默认 http://localhost:11001
pnpm build              # 构建编辑器独立应用（build:app），产物 packages/editor/dist/
pnpm build:lib          # 通过 turbo 构建对外发布的 ESM SDK + 类型声明，产物 packages/editor/es/ 与 types/
pnpm build:playground   # 通过 turbo 构建 SDK 后构建 playground，产物 apps/playground/dist/
pnpm build:analyzer     # 构建并输出体积分析报告（build-analysis:esm 是 SDK 版）
pnpm typecheck          # 类型检查（editor SDK → playground → 根 scripts）
pnpm lint               # eslint 全量检查
pnpm test               # vitest 全量运行
pnpm preview            # 预览编辑器 dist/ 构建产物
pnpm commit             # git add . + commitizen 交互式提交
pnpm release            # 一键发布（预检 → 选版本 → 构建 → CHANGELOG → commit/tag → npm）
```

## 如何测试

测试框架只覆盖 `scripts/` 下的脚本：vitest，配置见 [vitest.config.mts](vitest.config.mts)，测试文件与被测脚本同目录（如 `scripts/verify-ai-attribution.test.ts`）。`packages/editor/src` 是浏览器应用，目前没有任何测试，也就没有跑它的命令。

```sh
pnpm test                                        # 全量运行
pnpm test:watch                                  # 监听模式
pnpm test scripts/verify-ai-attribution.test.ts  # 只跑某个测试文件
pnpm test -t "reports the 1-based line number"   # 只跑名字匹配的用例
```

其余验证手段：

- pnpm typecheck —— 类型检查，`pre-push` 钩子会自动执行。会先构建 editor SDK，再检查 playground 与根 `scripts/`（根 `tsconfig.json` 只包含 `scripts`）。
- pnpm lint —— 注意：`eslint .` 走 eslint 8 的默认扩展名，实际只覆盖 .js 文件，`scripts/` 与 `packages/editor/src` 的 .ts/.tsx 并不在其中；.ts 只在提交时由 lint-staged 按显式路径校验。
- pnpm build / pnpm build:lib —— 改动 `packages/editor/src/export/` 或 `packages/editor/config/` 时，确认构建通过。

## 部署

仅 GitHub Pages 部署 `apps/playground`（[.github/workflows/docs.yml](.github/workflows/docs.yml)，`release` 分支触发）。不再部署编辑器独立应用，也不再支持远程服务器部署。

## 项目风格

- 代码风格见 [.eslintrc.js](.eslintrc.js)、[.prettierrc](.prettierrc)、[.editorconfig](.editorconfig)。
- 每次新增或修改代码后、结束任务前，必须对本次改动的代码文件执行 Prettier；未执行或 `prettier --check` 不通过，不算完成。
- 先执行 `pnpm exec prettier --write <本次改动文件...>`，再用同一组文件执行 `pnpm exec prettier --check <本次改动文件...>`。
- 只格式化本次改动文件；Prettier 结果就是最终格式，不再手改缩进、换行或空行。
- lint / format 的忽略清单见 [.eslintignore](.eslintignore) 与 [.prettierignore](.prettierignore)。

## 文档语言

文档默认中文：`{name}.md` 即中文正文，不再有 `.zh.md` 后缀，也不再有配对清单与校验脚本。

README 例外：仓库根目录与每个子包的 README 都维护中英两份——[README.md](README.md) 是默认的中文正文，同目录下的 `README.en.md` 是英文版，两者在标题下互为语言切换行。切换行固定写作 `中文 | English`，中英两侧的标签文字保持一致。新增子包时同时补齐这两个文件。

其余文档只维护中文，不要创建英文副本。

产品 UI 的国际化见 `packages/editor/src/i18n/`，与本节的文档语言无关。

## git 提交

执行任何 git 提交前，必须先读取并遵循 [docs/git-commit.md](docs/git-commit.md)。

硬性要求：提交信息不得出现任何第三方 AI agent 的归属标识。

## 回答风格

必须：
- 先给判断（符合/不符合、能/不能），再给依据。
- 只列与问题直接相关的缺口或事实，用表格/短列表承载。
- 给出明确的下一步或待确认点。

禁止：
- 铺垫、背景、动机、免责声明。
- 把“可能相关”的边界全倒出来，用覆盖面代替判断。
- 一个结论配多套方案，或把筛选成本反问回给用户。
