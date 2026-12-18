import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { env } from '@/config/env';
import { type FileDto } from '@/dto/FileDto';
import { type IFilesService } from '@/services/IFilesService';

/**
 * 本地磁盘实现：把文件写入 UPLOAD_DIR。
 * 不在类上直接注册容器，具体绑定统一由 config/container.ts 的组合根完成。
 */
export class FilesService implements IFilesService {
  /**
   * 保存文件元数据；传入 buffer 时一并落盘。
   * 注意：落盘放在 Controller 校验通过之后，避免非法请求留下孤儿文件。
   */
  async save(fileDto: FileDto, buffer?: Buffer): Promise<FileDto> {
    if (buffer) {
      await mkdir(env.uploadDir, { recursive: true });
      await writeFile(join(env.uploadDir, fileDto.filename), buffer);
    }
    return fileDto;
  }
}
