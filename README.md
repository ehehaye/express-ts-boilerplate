# express-ts-boilerplate

基于 Express 5、TypeScript、typedi 与 routing-controllers 的轻量 API 脚手架。开发与生产默认使用 Bun，构建产物同时兼容 Node.js 22+ 的 ESM 运行时。

## 特性

- **依赖反转**：Controller 只依赖抽象接口与 DI Token，具体实现由组合根统一绑定，可替换而不改动调用方
- 依赖注入（typedi）与装饰式路由（routing-controllers）
- DTO 校验（class-validator）与白名单过滤
- 单文件上传（multer，内存缓冲 + 文件头校验，校验通过后才落盘）
- CORS、Gzip、Helmet、限流、Morgan/Log4js 日志
- 全局错误处理、`/health` 健康检查、SIGINT/SIGTERM 优雅退出
- Bun 单元测试、依赖注入测试与端到端冒烟测试
- 源码注释与协作约定均为中文（见 [AGENTS.md](./AGENTS.md)）

## 环境要求

- Bun >= 1.0（开发与构建），已在 `package.json` 中通过 `packageManager` 固定版本
- Node.js >= 22（可选，用于运行 `bundle/index.js`）

## 快速开始

```bash
bun install
bun run dev        # http://localhost:9000/health
```

## 构建与运行

```bash
bun run build      # 先清空 bundle，再 tsc + tsc-alias
bun run start      # Bun 运行生产产物
bun run start:node # Node.js 运行同一份 ESM 产物
```

## 验证

```bash
bun run test       # 25 项测试：单元 + 依赖注入 + 上传端到端
bun run lint       # ESLint 9 扁平配置
bun run lint:fix
```

## 环境变量

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `PORT` | `9000` | 监听端口，必须是 0-65535 的整数 |
| `UPLOAD_DIR` | `uploads` | 上传目录，相对路径按工作目录解析，启动时校验可写 |
| `NODE_ENV` | `development` | `development` 时日志级别为 debug |
| `CORS_ORIGIN` | 未设置 | 逗号分隔的允许来源；未设置时允许任意来源 |

Bun 会自动加载 `.env` / `.env.local` / `.env.<NODE_ENV>`。

## API

- `GET /health` → `{ "status": "ok" }`，不计入限流
- `POST /files/upload/md`：multipart 字段名 `file`，仅接受 Markdown 文本。成功返回文件元数据；类型不符、内容伪造、缺少字段或多余字段均返回 400。

## 架构说明

MVC 各层遵循依赖反转，避免上层强绑定具体实现：

```text
Controller ──依赖──> IFilesService（接口 + FILES_SERVICE Token）
                          ↑ 绑定
                     container.ts（组合根）
                          ↑ 实现
                     FilesService
```

- `src/services/IFilesService.ts` 定义抽象接口与 TypeDI Token。
- `src/config/container.ts` 是**唯一**做「抽象 → 实现」绑定的地方。
- `src/index.ts` 启动时先加载组合根，再由 routing-controllers 解析控制器。
- Controller 以 `@Service({ transient: true })` 注册，确保替换绑定后依赖能重新注入。

要更换持久化实现（如接入 S3、数据库），只需新增一个 `implements IFilesService` 的类，并修改组合根中的一行绑定。

## 安全说明

- 允许类型以文件头（magic bytes）二次校验，客户端声明的 `Content-Type` 不可单独信任。
- SVG 不在允许列表中，避免上传内容被直接浏览时产生 XSS。
- 文件名由 UUID + 基于 MIME 的固定扩展名生成，不使用用户提供的文件名拼接路径。
- 文件在校验通过后由 Service 落盘，非法请求不会留下孤儿文件。
- 限流默认 100 次 / 15 分钟 / IP，使用 `RateLimit` 响应头。部署在反向代理后请按实际拓扑配置 `trust proxy`。

## 目录结构

```text
bundle/                   构建产物（构建前自动清理）
logs/                     Log4js 输出
src/
├── config/
│   ├── env.ts            环境变量读取与启动校验
│   └── container.ts      DI 组合根（抽象 → 实现绑定）
├── controllers/          MVC 控制器
├── dto/                  数据传输对象与校验
├── exceptions/           业务异常
├── middlewares/          上传与错误处理中间件
├── services/
│   ├── IFilesService.ts  文件服务抽象与 DI Token
│   └── FilesService.ts   本地磁盘实现
├── utils/                日志、网络、文件类型工具
└── index.ts              应用装配与启动入口
tests/                    单元、依赖注入与端到端测试
types/                    环境类型声明
uploads/                  上传落盘目录
AGENTS.md                 AI 助手协作约定
```

## 扩展建议

目前 `FilesService.save()` 负责把已校验的文件写入 `UPLOAD_DIR`。接入数据库或对象存储时，新增实现接口的类并在组合根替换绑定即可，无需改动 Controller；同时可补充删除旧文件、重复检测与访问授权。
