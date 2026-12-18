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
      uploadedFile?: {
        buffer: Buffer;
        filename: string;
      };
    }
  }
}

export {};
