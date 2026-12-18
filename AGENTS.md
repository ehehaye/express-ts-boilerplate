# AGENTS.md

本文件为 AI 编码助手提供项目上下文与协作约定。修改代码前请先阅读本文件。

## 项目概述

基于 Express 5 + TypeScript 的轻量 API 脚手架，使用 Bun 开发与构建，采用 typedi + routing-controllers 实现 MVC 与依赖注入。生产 ESM 产物同时兼容 Node.js 22+。

## 环境与命令

- 包管理器：Bun（>= 1.0），锁文件 `bun.lock`，不要引入 pnpm/npm/yarn 锁文件。
- 常用命令：
  - `bun run dev`：开发启动，监听 9000 端口。
  - `bun run build`：先清空 `bundle/`，再 `tsc && tsc-alias`。
  - `bun run start` / `bun run start:node`：分别用 Bun / Node 运行生产产物。
  - `bun test tests`：运行全部单元测试与端到端测试。
  - `bun run lint` / `bun run lint:fix`：ESLint 9 扁平配置检查与修复。

任何改动完成后，必须依次通过 `bun run lint`、`bun run build`、`bun test tests` 三项检查。

## 目录结构

```text
src/
├── config/        环境变量校验（env.ts）与 DI 组合根（container.ts）
├── controllers/   MVC 控制器，只负责请求接入与响应组装
├── dto/           数据传输对象与 class-validator 校验规则
├── exceptions/    业务异常（统一 400 结构）
├── middlewares/   上传校验、全局错误处理
├── services/      业务逻辑与持久化实现
├── utils/         日志、网络、文件类型工具
└── index.ts       应用装配与启动入口
tests/             Bun 测试（含端到端上传测试）
types/             全局类型声明
```

## 架构约定

- **依赖反转**：Controller 与上层模块只依赖抽象接口与 TypeDI Token，不得 import 具体实现。当前示例为 `IFilesService` + `FILES_SERVICE` Token；具体实现由 `src/config/container.ts` 组合根统一绑定。新增服务时沿用这一模式。
- **单一绑定点**：抽象到实现的绑定只允许出现在组合根，禁止在业务代码中 `Container.set`。
- **Controller 职责**：仅做参数接收、校验委托和响应包装，业务逻辑放在 Service 层。
- **上传落盘时机**：文件写入必须在 DTO 校验通过之后由 Service 完成，避免非法请求产生孤儿文件。
- **启动校验**：环境变量在 `src/config/env.ts` 中集中读取与校验，相对路径统一解析为绝对路径。

## 编码规范

- 源码注释使用中文，重点说明「为什么」而非逐行翻译代码。
- TypeScript 保持 `strict`，不要用关闭严格检查的方式绕过类型错误；DI 字段用 `!` 断言。
- 路径别名使用 `@/` 指向 `src/`。
- 格式化遵循 `prettier.config.js`（单引号、分号、2 空格、120 列、箭头函数省略单参数括号）。
- 自定义异常若继承 routing-controllers 的 HttpError，需在构造函数中恢复原型以保证 `instanceof` 正常。

## 测试约定

- 测试文件放在 `tests/`，命名 `*.test.ts`。
- 覆盖三类：纯逻辑单元测试、依赖反转与注入行为测试、HTTP 端到端测试。
- 端到端测试通过 `Bun.spawn` 启动真实服务，必须持续排空子进程 stdout/stderr，否则服务会因 EPIPE 退出导致偶发失败。
- 测试产生的上传文件要在 `afterAll` 中清理。

## Git 提交规范

- 提交信息使用 Angular 风格，正文用中文，格式：`type(scope): 中文描述`。
- 常用 type：`feat`、`fix`、`refactor`、`test`、`chore`、`docs`、`build`、`perf`。
- 示例：`refactor(di): 通过依赖反转解耦 MVC 并补充中文注释`。
- 整理历史使用非交互 rebase（`GIT_SEQUENCE_EDITOR` / `GIT_EDITOR` 脚本），rebase 前先创建备份分支，完成后确认代码树与备份一致。

## 依赖升级

- 逐个升级依赖，每次升级后定点运行相关测试与构建，确认回归通过再继续。
- 注意 peer 约束：routing-controllers 要求 class-validator `^0.14.x`；typescript-eslint 要求 TypeScript `< 6.1`。除非框架同步升级，否则不要跨过这些边界。
- 若出现重复类型定义冲突，用 `bun install` 重建依赖树，必要时通过 package.json 的 `overrides` 统一版本。
