import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Service } from 'typedi';
import { env } from '@/config/env';
import { FileDto } from '@/dto/FileDto';

@Service()
export class FilesService {
  async save(fileDto: FileDto, buffer?: Buffer) {
    if (buffer) {
      await mkdir(env.uploadDir, { recursive: true });
      await writeFile(join(env.uploadDir, fileDto.filename), buffer);
    }
    return fileDto;
  }
}
