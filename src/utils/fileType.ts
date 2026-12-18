const SIGNATURES: Array<[mime: string, matches: (buffer: Buffer) => boolean]> = [
  ['image/jpeg', buffer => buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))],
  ['image/png', buffer => buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))],
  ['image/gif', buffer => ['GIF87a', 'GIF89a'].includes(buffer.subarray(0, 6).toString('ascii'))],
  [
    'image/webp',
    buffer => buffer.subarray(0, 4).toString('ascii') === 'RIFF' && buffer.subarray(8, 12).toString('ascii') === 'WEBP',
  ],
  ['application/pdf', buffer => buffer.subarray(0, 5).toString('ascii') === '%PDF-'],
];

export const MIME_EXTENSIONS: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/gif': '.gif',
  'image/webp': '.webp',
  'application/pdf': '.pdf',
  'text/markdown': '.md',
  'text/plain': '.txt',
};

const isTextual = (buffer: Buffer): boolean => {
  if (buffer.includes(0)) return false;
  new TextDecoder('utf-8', { fatal: true }).decode(buffer);
  return true;
};

export function detectMimeType(buffer: Buffer): string | null {
  for (const [mime, matches] of SIGNATURES) {
    if (matches(buffer)) return mime;
  }

  try {
    return isTextual(buffer) ? 'text/plain' : null;
  } catch {
    return null;
  }
}

export function matchesDeclaredType(buffer: Buffer, declaredType: string): boolean {
  const detected = detectMimeType(buffer);
  if (!detected) return false;
  return detected === declaredType || (declaredType.startsWith('text/') && detected === 'text/plain');
}
