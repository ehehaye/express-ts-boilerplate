import multer from 'multer';
import { type Options } from 'multer';
import { Request, Response, NextFunction } from 'express';
import { v6 as uuid } from 'uuid';
import { BadArgusException } from '@/exceptions/BadArgusException';
import { MIME_EXTENSIONS, matchesDeclaredType } from '@/utils/fileType';

const TYPES_IMAGE = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
const ALLOWED_TYPES = [...TYPES_IMAGE, 'text/markdown', 'application/pdf', 'text/plain'];

const validationError = (code: string, message: string) => [
  {
    property: 'file',
    constraints: { [code]: message },
  },
];

const filter =
  (types: string[]): Options['fileFilter'] =>
  (req, file, cb) => {
    if (types.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new BadArgusException(validationError('MIME_TYPE', `Invalid file type: ${file.mimetype}`)));
    }
  };

const defaultMulterOptions: Options = {
  storage: multer.memoryStorage(),
  limits: {
    fieldNameSize: 255,
    fileSize: 10 * 1024 * 1024,
    files: 1,
  },
  fileFilter: filter(ALLOWED_TYPES),
};

const uploadMiddleware = (multerOptions: Pick<Options, 'fileFilter' | 'limits'>) => {
  const upload = multer({ ...defaultMulterOptions, ...multerOptions }).single('file');

  return (req: Request, res: Response, next: NextFunction) => {
    upload(req, res, async err => {
      if (err) {
        const normalized =
          err instanceof multer.MulterError ? new BadArgusException(validationError(err.code, err.message)) : err;
        return next(normalized);
      }

      const file = req.file;

      if (!file) {
        return next(new BadArgusException(validationError('MISSING_FILE', `Missing file for field 'file'`)));
      }

      if (!matchesDeclaredType(file.buffer, file.mimetype)) {
        return next(
          new BadArgusException(validationError('MIME_MISMATCH', `File content does not match ${file.mimetype}`)),
        );
      }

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
