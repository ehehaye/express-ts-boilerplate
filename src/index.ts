// 首先加载反射元数据：routing-controllers / typedi 的装饰器依赖它。
import 'reflect-metadata';
// 组合根：导入时完成“抽象 → 具体实现”的绑定，必须在控制器被实例化前执行。
import '@/config/container';
import { useContainer, useExpressServer } from 'routing-controllers';
import { Container } from 'typedi';
import express, { type Express } from 'express';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import os from 'os';
import cors from 'cors';
import compression from 'compression';
import morgan from 'morgan';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { env, ensureUploadDir } from '@/config/env';
import { ErrorMiddleware } from '@/middlewares/ErrorMiddleware';
import { httpLogger, shutdownLogging } from '@/utils/log4js';
import { getNetworkAddresses } from '@/utils/net';

// ESM 下没有 __dirname / require，按当前模块路径重建。
const require = createRequire(import.meta.url);
const pkg = require('express/package.json') as { version: string };
const currentDir = dirname(fileURLToPath(import.meta.url));

/** 装配应用：注册中间件、控制器与全局错误处理，不负责监听端口。 */
export function createApp(): Express {
  // 让 routing-controllers 从 TypeDI 容器解析控制器与中间件。
  useContainer(Container);

  const app = express();
  app.disable('x-powered-by');

  // 健康检查放在限流之前，便于探针无条件访问。
  app.use(cors({ origin: env.corsOrigins ?? true }));
  app.get('/health', (_req, res) => res.json({ status: 'ok' }));

  // 限流：15 分钟 100 次，使用 draft-7 标准响应头。
  app.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 100,
      standardHeaders: 'draft-7',
      legacyHeaders: false,
      message: { message: 'Too many requests, please try again later' },
    }),
  );

  // 通用中间件：请求体解析 → 压缩 → 安全头 → HTTP 访问日志。
  app
    .use(express.json())
    .use(express.urlencoded({ extended: true }))
    .use(compression())
    .use(helmet())
    .use(
      morgan('tiny', {
        stream: {
          write: message => httpLogger.info(message.trim()),
        },
      }),
    );

  // 由 routing-controllers 扫描控制器；defaultErrorHandler 关闭后交给 ErrorMiddleware。
  useExpressServer(app, {
    controllers: [join(currentDir, 'controllers', '*.js'), join(currentDir, 'controllers', '*.ts')],
    middlewares: [ErrorMiddleware],
    defaultErrorHandler: false,
    classTransformer: true,
    validation: { whitelist: true, forbidNonWhitelisted: true, stopAtFirstError: false },
  });

  return app;
}

/** 启动服务：校验运行环境、监听端口，并注册优雅退出钩子。 */
export async function start() {
  // 启动前确保上传目录存在且可写，避免请求到来时才失败。
  await ensureUploadDir();
  const app = createApp();
  const server = app.listen(env.port, '0.0.0.0', () => {
    // 端口为 0 时由系统分配，从 server.address() 取实际端口用于日志展示。
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : env.port;
    console.info(
      os.EOL +
        `Express@${pkg.version} based on NodeJS@${process.version} is running at ${os.EOL}` +
        ` ➡️ Local: http://localhost:${port}${os.EOL}` +
        getNetworkAddresses()
          .map(addr => ` ➡️ Network: http://${addr}:${port}`)
          .join(os.EOL),
    );
  });

  server.on('error', error => {
    console.error('Server failed to start:', error);
    process.exitCode = 1;
  });

  // 收到终止信号后停止接收新请求，待现存请求处理完再刷写日志并退出。
  const shutdown = () => {
    server.close(async () => {
      await shutdownLogging();
      process.exit(0);
    });
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);

  return server;
}

// 仅在作为入口运行时启动服务；被 import 时只暴露 createApp / start。
const isEntryPoint =
  (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) ||
  (import.meta as ImportMeta & { main?: boolean }).main;

if (isEntryPoint) void start();
