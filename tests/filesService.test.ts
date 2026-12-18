import { describe, expect, test } from 'bun:test';
import { FilesService } from '../src/services/FilesService';
import { FileDto } from '../src/dto/FileDto';

describe('FilesService', () => {
  test('save returns the incoming DTO', async () => {
    const dto = Object.assign(new FileDto(), { filename: 'uuid.md', size: 1 });

    expect(await new FilesService().save(dto)).toBe(dto);
  });
});
