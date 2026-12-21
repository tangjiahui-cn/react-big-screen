# Web 项目目录规范

适用于仓库中的 Web 项目；已有目录不自动批量迁移，修改相关模块时按本规范逐步调整。

## 目录结构

```text
src/
  components/<component>/
    index.tsx
    index.module.less
  hooks/
    index.ts
    use<Name>.ts
  pages/<page>/
    index.tsx
    index.module.less
```

## components

- 结构约束：一个组件一个目录，目录名使用组件名称，不放到页面目录下。
- 文件约束：目录内只允许 `index.tsx` 和可选的 `index.module.less`；有样式才创建，不建空文件。
- 边界约束：只放 React 组件，不放页面、hooks 或通信逻辑。

## hooks

- 结构约束：放在 `src/hooks/`；只允许 `index.ts` 和 `use[A-Z][A-Za-z0-9]*.ts`；不建子目录，不放其他文件。
- 文件约束：每个 hook 独立文件；`index.ts` 是唯一入口，只做重导出，每个 hook 只能重导出一次。
- 导入约束：调用方只能从 hooks 目录入口导入，禁止直接引用单个 hook 文件。

## pages

- 结构约束：所有页面级入口（包括路由页面和本地调试页）统一放在 `src/pages/`，一个页面一个目录。
- 文件约束：目录内只允许 `index.tsx` 和可选的 `index.module.less`；有样式才创建，不建空文件。
- 边界约束：页面只做页面级组装；交互组件放 `components/`，hooks 放 `hooks/`。
