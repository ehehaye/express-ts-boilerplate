import { access, mkdir } from 'node:fs/promises';
import { constants } from 'node:fs';
import { isAbsolute, resolve } from 'node:path';

const parsedPort = Number(process.env.PORT ?? 9000);
if (!Number.isInteger(parsedPort) || parsedPort < 0 || parsedPort > 65535) {
  throw new Error(`Invalid PORT: ${process.env.PORT}`);
}

const rawUploadDir = process.env.UPLOAD_DIR ?? 'uploads';
if (!rawUploadDir.trim()) {
  throw new Error('UPLOAD_DIR must not be empty');
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: parsedPort,
  uploadDir: isAbsolute(rawUploadDir) ? rawUploadDir : resolve(process.cwd(), rawUploadDir),
  corsOrigins: process.env.CORS_ORIGIN?.split(',')
    .map(origin => origin.trim())
    .filter(Boolean),
} as const;

export async function ensureUploadDir(): Promise<void> {
  await mkdir(env.uploadDir, { recursive: true });
  await access(env.uploadDir, constants.W_OK);
}
