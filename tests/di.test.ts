import 'reflect-metadata';
import { afterEach, describe, expect, test } from 'bun:test';
import { Container } from 'typedi';
import '@/config/container';
import { FILES_SERVICE, type IFilesService } from '../src/services/IFilesService';
import { FilesService } from '../src/services/FilesService';
import { FileDto } from '../src/dto/FileDto';
import { FilesController } from '../src/controllers/FilesController';

/** 验证依赖反转：Controller 只依赖抽象 Token，具体实现由组合根绑定且可替换。 */
describe('依赖注入反转', () => {
  const original = Container.get(FILES_SERVICE);

  afterEach(() => {
    Container.set({ id: FILES_SERVICE, type: original.constructor as new () => IFilesService });
  });

  test('组合根把 Token 绑定到默认实现', () => {
    expect(Container.get(FILES_SERVICE)).toBeInstanceOf(FilesService);
  });

  test('Controller 通过 Token 拿到抽象实现，而非硬编码类', async () => {
    const dto = Object.assign(new FileDto(), { filename: 'x.md', size: 1 });

    const controller = Container.get(FilesController);
    const result = await controller.upload(dto);

    expect(result).toEqual({ data: dto });
  });

  test('替换 Token 绑定即可切换实现，Controller 无需改动', async () => {
    const calls: FileDto[] = [];
    const stub: IFilesService = {
      async save(fileDto) {
        calls.push(fileDto);
        return Object.assign(new FileDto(), { ...fileDto, filename: 'stubbed.md' });
      },
    };
    Container.set(FILES_SERVICE, stub);

    const dto = Object.assign(new FileDto(), { filename: 'x.md', size: 1 });
    const result = await Container.get(FilesController).upload(dto);

    expect(calls).toEqual([dto]);
    expect(result.data.filename).toBe('stubbed.md');
  });
});
