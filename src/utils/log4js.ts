import log4js from 'log4js';
import { type DateFileAppender } from 'log4js';

// 开发环境输出 debug，其他环境只输出 info。
const level = process.env.NODE_ENV === 'development' ? 'debug' : 'info';

// 按日期切分日志文件的通用配置。
const commonConfig: Omit<DateFileAppender, 'filename'> = {
  type: 'dateFile',
  pattern: 'yyyy-MM-dd.log',
  alwaysIncludePattern: true,
  compress: false,
  keepFileExt: true,
};

// http 类日志同时写文件和控制台；error 类只落文件；默认类只输出控制台。
log4js.configure({
  appenders: {
    http: {
      ...commonConfig,
      filename: 'logs/http/http',
    },
    error: {
      ...commonConfig,
      filename: 'logs/error/error',
    },
    stdout: { type: 'stdout' },
  },
  categories: {
    default: { appenders: ['stdout'], level },
    http: { appenders: ['http', 'stdout'], level },
    error: { appenders: ['error'], level },
  },
});

export const logger = log4js.getLogger('default');
export const httpLogger = log4js.getLogger('http');
export const errorLogger = log4js.getLogger('error');

/** 优雅退出时刷写并完成日志落盘。 */
export function shutdownLogging(): Promise<void> {
  return new Promise(resolve => log4js.shutdown(() => resolve()));
}
