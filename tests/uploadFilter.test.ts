import { describe, expect, test } from 'bun:test';
import { BadArgusException } from '../src/exceptions/BadArgusException';
import { filter } from '../src/middlewares/uploadMiddleware';

type FilterCallback = (error?: Error | null, accept?: boolean) => void;

const runFilter = (types: string[], mimetype: string) =>
  new Promise<{ error?: Error | null; accept?: boolean }>(resolve => {
    filter(types)(
      {} as never,
      { mimetype } as never,
      ((error, accept) => resolve({ error, accept })) as FilterCallback,
    );
  });

describe('upload file filter', () => {
  test('accepts an allowed mime type', async () => {
    const result = await runFilter(['text/markdown'], 'text/markdown');

    expect(result.error).toBeFalsy();
    expect(result.accept).toBe(true);
  });

  test('rejects a disallowed mime type with a structured BadArgusException', async () => {
    const result = await runFilter(['text/markdown'], 'text/plain');

    expect(result.accept).toBeFalsy();
    expect(result.error).toBeInstanceOf(BadArgusException);
    expect(result.error?.message).toBe('Invalid arguments');
    expect((result.error as BadArgusException).errors[0]?.constraints).toEqual({
      MIME_TYPE: 'Invalid file type: text/plain',
    });
  });

  test('rejects everything when the allow-list is empty', async () => {
    const result = await runFilter([], 'image/png');

    expect(result.error).toBeInstanceOf(BadArgusException);
  });
});
