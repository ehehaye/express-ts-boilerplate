import { describe, expect, test } from 'bun:test';
import { detectMimeType, matchesDeclaredType, MIME_EXTENSIONS } from '../src/utils/fileType';

const bytes = (...values: number[]) => Buffer.from(values);

describe('file signature detection', () => {
  test('recognizes binary signatures', () => {
    expect(detectMimeType(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe('image/jpeg');
    expect(detectMimeType(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))).toBe('image/png');
    expect(detectMimeType(Buffer.from('GIF89a'))).toBe('image/gif');
    expect(detectMimeType(Buffer.from('RIFF0000WEBP'))).toBe('image/webp');
    expect(detectMimeType(Buffer.from('%PDF-1.7'))).toBe('application/pdf');
  });

  test('accepts plain text as text/plain', () => {
    expect(detectMimeType(Buffer.from('# heading\n'))).toBe('text/plain');
  });

  test('rejects binary data that is not a known type', () => {
    expect(detectMimeType(bytes(0x00, 0x01, 0x02, 0xff))).toBeNull();
  });

  test('matches text declarations but rejects spoofed binary types', () => {
    expect(matchesDeclaredType(Buffer.from('# heading'), 'text/markdown')).toBe(true);
    expect(matchesDeclaredType(Buffer.from('%PDF-1.7'), 'text/markdown')).toBe(false);
    expect(matchesDeclaredType(Buffer.from('plain'), 'image/png')).toBe(false);
  });

  test('maps every allowed mime type to a fixed extension', () => {
    for (const mime of [
      'image/jpeg',
      'image/png',
      'image/gif',
      'image/webp',
      'application/pdf',
      'text/markdown',
      'text/plain',
    ]) {
      expect(MIME_EXTENSIONS[mime]).toMatch(/^\.[a-z]+$/);
    }
  });
});
