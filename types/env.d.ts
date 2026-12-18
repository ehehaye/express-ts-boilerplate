/** 扩展全局类型声明：环境变量与 Express Request 上的自定义字段。 */
declare global {
  namespace NodeJS {
    interface ProcessEnv {
      NODE_ENV?: 'development' | 'production' | 'test';
      PORT?: string;
      UPLOAD_DIR?: string;
      CORS_ORIGIN?: string;
    }
  }

  namespace Express {
    interface Request {
      /** 上传中间件暂存的已校验文件，供通过校验后的 Service 落盘。 */
      uploadedFile?: {
        buffer: Buffer;
        filename: string;
      };
    }
  }
}

export {};
