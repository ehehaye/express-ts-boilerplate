import { describe, expect, test } from 'bun:test';
import { validate } from 'class-validator';
import { FileDto } from '../src/dto/FileDto';

const validDto = () =>
  Object.assign(new FileDto(), {
    originalname: 'notes.md',
    filename: 'uuid.md',
    mimetype: 'text/markdown',
    path: 'uuid.md',
    size: 128,
    description: 'a note',
    category: 'md',
  });

const propertiesInError = async (dto: FileDto) =>
  (await validate(dto)).map(error => error.property).sort();

describe('FileDto', () => {
  test('accepts a complete file payload', async () => {
    expect(await validate(validDto())).toEqual([]);
  });

  test('rejects missing required fields', async () => {
    const dto = validDto();
    delete (dto as Partial<FileDto>).size;
    delete (dto as Partial<FileDto>).path;

    expect(await propertiesInError(dto)).toEqual(['path', 'size']);
  });

  test('rejects non-string and non-number values', async () => {
    const dto = Object.assign(new FileDto(), {
      ...validDto(),
      originalname: 42,
      size: '128',
    });

    expect(await propertiesInError(dto)).toEqual(['originalname', 'size']);
  });

  test('allows optional fields to be absent', async () => {
    const dto = validDto();
    delete dto.description;
    delete dto.category;

    expect(await validate(dto)).toEqual([]);
  });
});
