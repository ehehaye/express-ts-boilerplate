import { IsNotEmpty, IsString, IsNumber, IsOptional, MaxLength, Min, Max } from 'class-validator';

// 与上传中间件的 fileSize 上限保持一致。
const MAX_FILE_SIZE = 10 * 1024 * 1024;

/**
 * 上传接口的 DTO：字段由上传中间件从 req.file 注入，
 * routing-controllers 会按装饰器做类型转换与校验，并拒绝未声明字段。
 */
export class FileDto {
  /** 用户原始文件名，仅用于展示，不参与落盘路径。 */
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  originalname!: string;

  /** 服务端生成的文件名（UUID + 白名单扩展名）。 */
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  filename!: string;

  /** 客户端声明的 MIME 类型，已由文件头二次校验。 */
  @IsNotEmpty()
  @IsString()
  @MaxLength(127)
  mimetype!: string;

  /** 可选描述。 */
  @IsString()
  @IsOptional()
  @MaxLength(1000)
  description?: string;

  /** 相对上传目录的存储路径。 */
  @IsNotEmpty()
  @IsString()
  @MaxLength(255)
  path!: string;

  /** 文件字节数，限制在 1 字节到 10MB 之间。 */
  @IsNotEmpty()
  @IsNumber()
  @Min(1)
  @Max(MAX_FILE_SIZE)
  size!: number;

  /** 业务分类，由路由补充（例如 md）。 */
  @IsOptional()
  @IsString()
  @MaxLength(64)
  category?: string;
}
