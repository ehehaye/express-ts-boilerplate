/**
 * 基于文件头（magic bytes）的类型识别。
 * 客户端声明的 Content-Type 可被伪造，因此上传校验必须读取实际字节。
 */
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

/** MIME 到固定扩展名的白名单映射：不用用户提供的原始扩展名。 */
export const MIME_EXTENSIONS: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/gif': '.gif',
  'image/webp': '.webp',
  'application/pdf': '.pdf',
  'text/markdown': '.md',
  'text/plain': '.txt',
};

/** 文本判定：不含 NUL 字节且能被严格 UTF-8 解码。 */
const isTextual = (buffer: Buffer): boolean => {
  if (buffer.includes(0)) return false;
  new TextDecoder('utf-8', { fatal: true }).decode(buffer);
  return true;
};

/** 识别文件真实类型；二进制签名优先，纯文本归为 text/plain，无法识别返回 null。 */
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

/**
 * 判断文件内容是否与声明类型一致。
 * 文本类声明（如 text/markdown）无法从字节区分具体格式，统一按纯文本放行。
 */
export function matchesDeclaredType(buffer: Buffer, declaredType: string): boolean {
  const detected = detectMimeType(buffer);
  if (!detected) return false;
  return detected === declaredType || (declaredType.startsWith('text/') && detected === 'text/plain');
}
