import { access, mkdir } from 'node:fs/promises';
import { constants } from 'node:fs';
import { isAbsolute, resolve } from 'node:path';

/**
 * 启动时一次性读取并校验环境变量，避免错误配置拖到请求阶段才暴露。
 * 端口必须是 0-65535 的整数。
 */
const parsedPort = Number(process.env.PORT ?? 9000);
if (!Number.isInteger(parsedPort) || parsedPort < 0 || parsedPort > 65535) {
  throw new Error(`Invalid PORT: ${process.env.PORT}`);
}

const rawUploadDir = process.env.UPLOAD_DIR ?? 'uploads';
if (!rawUploadDir.trim()) {
  throw new Error('UPLOAD_DIR must not be empty');
}

/** 全局只读配置：相对路径统一解析为绝对路径，避免受运行时 cwd 影响。 */
export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: parsedPort,
  uploadDir: isAbsolute(rawUploadDir) ? rawUploadDir : resolve(process.cwd(), rawUploadDir),
  corsOrigins: process.env.CORS_ORIGIN?.split(',')
    .map(origin => origin.trim())
    .filter(Boolean),
} as const;

/** 启动前确保上传目录存在且可写。 */
export async function ensureUploadDir(): Promise<void> {
  await mkdir(env.uploadDir, { recursive: true });
  await access(env.uploadDir, constants.W_OK);
}
