import multer from 'multer';
import { type Options } from 'multer';
import { Request, Response, NextFunction } from 'express';
import { v6 as uuid } from 'uuid';
import { BadArgusException } from '@/exceptions/BadArgusException';
import { MIME_EXTENSIONS, matchesDeclaredType } from '@/utils/fileType';

// 默认允许的图片类型；SVG 因 XSS 风险不在列表内。
const TYPES_IMAGE = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
const ALLOWED_TYPES = [...TYPES_IMAGE, 'text/markdown', 'application/pdf', 'text/plain'];

/** 构造符合 class-validator 结构的错误信息，供全局错误中间件统一序列化。 */
const validationError = (code: string, message: string) => [
  {
    property: 'file',
    constraints: { [code]: message },
  },
];

/**
 * 第一层校验：仅按客户端声明的 MIME 过滤，快速拒绝明显不合规的文件。
 * 声明可被伪造，因此之后还有基于文件头的第二层校验。
 */
const filter =
  (types: string[]): Options['fileFilter'] =>
  (req, file, cb) => {
    if (types.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new BadArgusException(validationError('MIME_TYPE', `Invalid file type: ${file.mimetype}`)));
    }
  };

// 使用内存存储：先拿到完整字节做内容校验，通过后再决定是否落盘。
const defaultMulterOptions: Options = {
  storage: multer.memoryStorage(),
  limits: {
    fieldNameSize: 255,
    fileSize: 10 * 1024 * 1024,
    files: 1,
  },
  fileFilter: filter(ALLOWED_TYPES),
};

/**
 * 生成上传中间件：把上传结果挂到 req.uploadedFile 与 req.body，供后续 DTO 校验使用。
 * 此处不写文件；落盘由校验通过后的 Service 完成，避免非法请求产生孤儿文件。
 */
const uploadMiddleware = (multerOptions: Pick<Options, 'fileFilter' | 'limits'>) => {
  const upload = multer({ ...defaultMulterOptions, ...multerOptions }).single('file');

  return (req: Request, res: Response, next: NextFunction) => {
    upload(req, res, async err => {
      // multer 自身错误（超限、字段错误等）规范化为统一业务异常。
      if (err) {
        const normalized =
          err instanceof multer.MulterError ? new BadArgusException(validationError(err.code, err.message)) : err;
        return next(normalized);
      }

      const file = req.file;
      if (!file) {
        return next(new BadArgusException(validationError('MISSING_FILE', `Missing file for field 'file'`)));
      }

      // 第二层校验：文件内容（magic bytes）必须与声明类型一致。
      if (!matchesDeclaredType(file.buffer, file.mimetype)) {
        return next(
          new BadArgusException(validationError('MIME_MISMATCH', `File content does not match ${file.mimetype}`)),
        );
      }

      // 文件名由 UUID + 白名单扩展名生成，不信任用户提供的原始文件名。
      const filename = `${uuid()}${MIME_EXTENSIONS[file.mimetype] ?? '.bin'}`;
      req.uploadedFile = { buffer: file.buffer, filename };
      req.body = {
        ...req.body,
        originalname: file.originalname,
        filename,
        mimetype: file.mimetype,
        size: file.size,
        path: filename,
      };
      next();
    });
  };
};

export { uploadMiddleware, filter, ALLOWED_TYPES };
