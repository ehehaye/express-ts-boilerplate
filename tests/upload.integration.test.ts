import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { unlink } from 'node:fs/promises';
import { createServer } from 'node:net';
import { join } from 'node:path';

const getFreePort = () =>
  new Promise<number>((resolve, reject) => {
    const probe = createServer();
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const address = probe.address();
      const port = typeof address === 'object' && address ? address.port : 0;
      probe.close(() => resolve(port));
    });
  });

const PORT = await getFreePort();
const BASE_URL = `http://127.0.0.1:${PORT}`;
const projectRoot = join(import.meta.dir, '..');

const uploadedFiles: string[] = [];
let server: ReturnType<typeof Bun.spawn>;

const waitForServer = () =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('server did not start in time')), 8000);
    const decoder = new TextDecoder();
    // Keep draining both streams: closing stdout early makes the child die on EPIPE.
    void (async () => {
      for await (const chunk of server.stdout as ReadableStream<Uint8Array>) {
        if (decoder.decode(chunk).includes('is running at')) {
          clearTimeout(timer);
          resolve();
        }
      }
    })();
    void (async () => {
      for await (const chunk of server.stderr as ReadableStream<Uint8Array>) {
        void chunk;
        // drain stderr to avoid blocking the child process
      }
    })();
  });

const upload = (content: string, type: string, name: string) => {
  const form = new FormData();
  form.append('file', new File([content], name, { type }));
  return fetch(`${BASE_URL}/files/upload/md`, { method: 'POST', body: form });
};

beforeAll(async () => {
  server = Bun.spawn(['bun', 'run', 'src/index.ts'], {
    cwd: projectRoot,
    env: { ...process.env, PORT: String(PORT) },
    stdout: 'pipe',
    stderr: 'pipe',
  });
  await waitForServer();
});

afterAll(async () => {
  server?.kill();
  await Promise.all(uploadedFiles.map(filename => unlink(join(projectRoot, 'uploads', filename)).catch(() => {})));
});

describe('POST /files/upload/md (end to end)', () => {
  test('exposes a health endpoint without rate-limit headers', async () => {
    const response = await fetch(`${BASE_URL}/health`);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: 'ok' });
    expect(response.headers.get('ratelimit-limit')).toBeNull();
  });

  test('accepts a markdown file and returns its metadata', async () => {
    const response = await upload('# hello\n', 'text/markdown', 'hello.md');
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('application/json');
    expect(body.data).toMatchObject({
      originalname: 'hello.md',
      mimetype: 'text/markdown',
      category: 'md',
      size: 8,
    });
    expect(body.data.filename).toMatch(/\.md$/);
    uploadedFiles.push(body.data.filename);
    expect(response.headers.get('ratelimit')).toContain('limit=100');
  });

  test('rejects a non-markdown file with 400 and a structured error', async () => {
    const response = await upload('hello', 'text/plain', 'hello.txt');
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.message).toBe('Invalid arguments');
    expect(body.errors[0].constraints.MIME_TYPE).toBe('Invalid file type: text/plain');
  });

  test('rejects a file whose content does not match its declared type', async () => {
    const response = await upload('%PDF-1.7 fake', 'text/markdown', 'fake.md');
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.errors[0].constraints.MIME_MISMATCH).toContain('does not match');
  });

  test('rejects unexpected body fields via DTO whitelist', async () => {
    const form = new FormData();
    form.append('file', new File(['# hello'], 'hello.md', { type: 'text/markdown' }));
    form.append('surprise', 'not-in-dto');

    const response = await fetch(`${BASE_URL}/files/upload/md`, { method: 'POST', body: form });

    expect(response.status).toBe(400);
  });
});
