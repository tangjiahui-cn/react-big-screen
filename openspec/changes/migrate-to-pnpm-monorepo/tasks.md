# Tasks

## 1. 建立 workspace 并迁移 editor

- [x] 1.1 创建 `apps/`、`server/`、`server/user/`、`packages/editor` 目录，新增 `server/README.md` 说明后端服务分类与放置约定，并用 `server/user/README.md` 占位保留预留目录；验证 `test -f server/README.md && test -f server/user/README.md && test ! -f server/user/package.json` 通过
- [x] 1.2 用 `git mv` 将 `src`、`config`、`public`、`index.html`、`typings.d.ts`、`vite.config.ts`、`tsconfig.json` 移入 `packages/editor`；验证根目录不再存在这些条目，且 `git status` 显示为 rename
- [x] 1.3 更新 `pnpm-workspace.yaml` 为 `apps/*`、`server/*`、`packages/*` 并保留 `allowBuilds`；验证 `pnpm list -r --depth -1` 列出 `@rbs-ai/editor`（playground 在后续任务创建）
- [x] 1.4 拆分 `package.json`：根改为 private workspace 根（`react-big-screen-monorepo`），保留共享工具与编排脚本；新建 `packages/editor/package.json`，`name` 改为 `@rbs-ai/editor`，迁移原依赖与构建脚本，`module` / `types` / `files` 保持相对路径；验证 `pnpm install` 成功且 `node -p "require('./packages/editor/package.json').name"` 输出 `@rbs-ai/editor`
- [x] 1.5 更新 `docs/architecture.md` 中 `src/` 相关路径为 `packages/editor/src/`，并更新 `AGENTS.md` 的仓库结构小节；验证 `grep -n "packages/editor/src" docs/architecture.md AGENTS.md` 有结果

## 2. Editor SDK 构建与发布

- [x] 2.1 校正 `packages/editor/config/vite.base.ts`、`config/utils/index.ts`、`vite.config.ts`、`tsconfig.json` 的根路径与 include，确保仍读取 `packages/editor/package.json` 与 `src`；验证 `pnpm --filter @rbs-ai/editor build:lib` 通过
- [x] 2.2 验证 SDK 产物与 external 行为：`test -f packages/editor/es/index.mjs && test -f packages/editor/es/style.css && test -f packages/editor/types/src/export/index.d.ts`，并 grep `es/index.mjs` 确认 React、antd 仍从外部导入
- [x] 2.3 调整根 `scripts/publish.sh` 与 `scripts/checkLogin.sh`：在 `packages/editor` 内更新版本并执行 `npm publish --access public`，在根目录生成 CHANGELOG；新增 `packages/editor/README.md` 作为 npm 页面；验证 `sh -n scripts/publish.sh scripts/checkLogin.sh` 通过且脚本包含 `--access public`
- [x] 2.4 更新根 `README.md` 与 `README.en.md` 的安装名、import 示例、样式路径及旧包名迁移说明；验证 `grep -n "@rbs-ai/editor" README.md README.en.md` 有结果，且不存在 `from "react-big-screen"` 的示例

## 3. Playground 应用

- [x] 3.1 创建 `apps/playground/package.json`（private、`@rbs-ai/editor` 使用 `workspace:*`）、`vite.config.ts`（port 11001、`base: "./"`）、`index.html`、`tsconfig.json`、`src/main.tsx`；先执行 `pnpm build:lib`，再验证 `pnpm --filter @rbs-ai/playground build` 成功
- [x] 3.2 在 `apps/playground/src/App.tsx` 实现 SDK 挂载与生命周期，引入 antd 样式与 `@rbs-ai/editor/es/style.css`，卸载时销毁引擎；验证 `pnpm dev:playground` 启动后 `curl -I http://localhost:11001` 返回 200，并在浏览器确认编辑器渲染
- [x] 3.3 实现顶部操作栏的编辑/预览切换与 `classic`、`multiple-components-interactive` 示例导入，切换模式时保存 JSON 并重建引擎，监听 `startPreview` 进入预览；验证两种模式、两个示例切换均正常，控制台无重复挂载报错
- [x] 3.4 新增 `apps/playground/README.md`，说明启动/构建命令与“依赖 editor 构建产物”的约束；验证 README 中的命令与 `apps/playground/package.json` 脚本及根脚本一致

## 4. 根工具链与命令

- [x] 4.1 完成根 `package.json` 脚本：`dev`、`dev:playground`、`build`、`build:lib`、`build:playground`、`typecheck`、`lint`、`test`、`publish-npm`、`preview`，移除 `build:github-page`；逐个执行可一次性完成的命令验证通过（`dev` 类在任务 6.3 验证）
- [x] 4.2 更新根 `tsconfig.json` 只检查 `scripts/`，`.husky/pre-commit` 改为 `pnpm typecheck`，并同步 `.gitignore`、`.eslintignore`、`.prettierignore` 的迁移后路径；验证 `pnpm typecheck`、`pnpm lint`、`pnpm test`、`sh -n .husky/pre-commit` 全部通过
- [x] 4.3 更新 `AGENTS.md` 的常用命令、测试路径与 `README.md` 的本地开发命令；验证文档中每条命令都能对应到根或子包 `package.json` 脚本

## 5. GitHub Pages 部署

- [x] 5.1 修改 `.github/workflows/docs.yml`：构建命令改为 `pnpm build:playground`，上传目录改为 `apps/playground/dist`，删除阿里云与日本服务器的 SSH 部署步骤及 `REMOTE_*` 引用；验证 workflow YAML 可被解析（如 `ruby -ryaml -e 'YAML.load_file(".github/workflows/docs.yml")'`）且 `grep -r "ssh-deploy" .github/workflows` 无结果
- [x] 5.2 更新 `README.md`、`README.en.md`、`AGENTS.md` 中的部署说明为“仅 GitHub Pages，部署 playground”；验证 `grep -rn "build:github-page\|ssh-deploy\|REMOTE_HOST" README.md README.en.md AGENTS.md .github/workflows` 无结果

## 6. 集成验证

- [x] 6.1 清理根级旧构建产物后重新安装依赖并验证 lockfile：`pnpm install` 后执行 `pnpm install --frozen-lockfile`，确认 workspace 与 lockfile 一致
- [x] 6.2 验证构建链路：`pnpm build:lib && pnpm build:playground` 成功，且 `apps/playground/dist/index.html` 中的资源引用为 `./assets/` 相对路径
- [x] 6.3 同时启动 `pnpm dev`（11000）与 `pnpm dev:playground`（11001），`curl -I` 两个地址均返回 200 后关闭进程
- [x] 6.4 执行 `pnpm typecheck`、`pnpm test`、`pnpm lint`、`pnpm build`，全部通过
- [x] 6.5 审查 `git status` 与目录树，确认根目录无遗留 `src/`、`es/`、`types/`、`dist/` 误入版本库，`server/` 占位（含 `server/user/`）与 `apps` / `packages` 分类完整

## Workflow follow-up

- 评审通过后归档本 change。
- 推送到 `release` 分支，确认 GitHub Pages 实际部署与仓库子路径加载正常。
- 确认 `@rbs-ai` npm scope 权限后发布首个 `@rbs-ai/editor` 版本，再决定旧包 `react-big-screen` 的 deprecate 时机。
