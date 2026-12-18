import { Token } from 'typedi';
import { type FileDto } from '@/dto/FileDto';

/**
 * 文件服务抽象（依赖反转中的“抽象”）。
 * Controller 只依赖这个接口，不关心数据最终落在本地磁盘、对象存储还是数据库。
 */
export interface IFilesService {
  /** 保存已通过校验的文件；buffer 缺省时仅处理元数据。 */
  save(fileDto: FileDto, buffer?: Buffer): Promise<FileDto>;
}

/**
 * 依赖注入令牌。
 * 用 Token 而不是具体类作为标识，替换实现时无需修改 Controller 的 import。
 */
export const FILES_SERVICE = new Token<IFilesService>('FILES_SERVICE');
