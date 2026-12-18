/* eslint-disable @typescript-eslint/no-explicit-any */
import { inspect } from 'util';
import { Middleware, ExpressErrorMiddlewareInterface } from 'routing-controllers';
import { Request, Response, NextFunction } from 'express';
import { Service } from 'typedi';
import { errorLogger } from '@/utils/log4js';

/** 全局后置错误中间件：统一记录日志并序列化错误响应。 */
@Service()
@Middleware({ type: 'after' })
export class ErrorMiddleware implements ExpressErrorMiddlewareInterface {
  error(error: any, req: Request, res: Response, next: NextFunction) {
    // 响应头已发出时不能再改写响应，交给 Express 默认处理器关闭连接。
    // 相关背景：https://github.com/typestack/routing-controllers/issues/630
    if (res.headersSent) return next(error);

    errorLogger.error(inspect(error, { showHidden: false, depth: null }));

    // 4xx 属于可预期业务错误，可回传细节；5xx 一律隐藏内部信息，仅记录到日志。
    const status = error.httpCode || 500;
    const isOperational = status < 500;

    res.status(status).json({
      message: isOperational ? error.message || 'Invalid request' : 'Internal error',
      errors: isOperational ? error.errors : undefined,
    });
  }
}
