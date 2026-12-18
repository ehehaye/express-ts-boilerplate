import 'reflect-metadata';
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

const require = createRequire(import.meta.url);
const pkg = require('express/package.json') as { version: string };
const currentDir = dirname(fileURLToPath(import.meta.url));

export function createApp(): Express {
  useContainer(Container);

  const app = express();
  app.disable('x-powered-by');

  app.use(cors({ origin: env.corsOrigins ?? true }));
  app.get('/health', (_req, res) => res.json({ status: 'ok' }));
  app.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 100,
      standardHeaders: 'draft-7',
      legacyHeaders: false,
      message: { message: 'Too many requests, please try again later' },
    }),
  );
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

  useExpressServer(app, {
    controllers: [join(currentDir, 'controllers', '*.js'), join(currentDir, 'controllers', '*.ts')],
    middlewares: [ErrorMiddleware],
    defaultErrorHandler: false,
    classTransformer: true,
    validation: { whitelist: true, forbidNonWhitelisted: true, stopAtFirstError: false },
  });

  return app;
}

export async function start() {
  await ensureUploadDir();
  const app = createApp();
  const server = app.listen(env.port, '0.0.0.0', () => {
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

const isEntryPoint =
  (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) ||
  (import.meta as ImportMeta & { main?: boolean }).main;

if (isEntryPoint) void start();
