import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { build } from 'vite';
import {
  blockLargeInlineBase64Plugin,
  findInlineBase64Violations,
  formatInlineBase64Violation,
  MAX_INLINE_BASE64_BYTES,
  MAX_INLINE_BASE64_BYTES_PER_FILE,
  scanInlineBase64,
} from './vite-plugin-block-large-inline-base64';

const temporaryDirectories: string[] = [];

function dataUri(size: number, fill = 1): string {
  return `data:image/png;base64,${Buffer.alloc(size, fill).toString('base64')}`;
}

function pngBase64(size: number): string {
  const bytes = Buffer.alloc(size, 1);
  Buffer.from([0x89, 0x50, 0x4e, 0x47]).copy(bytes);
  return bytes.toString('base64');
}

afterEach(async () => {
  await Promise.all(temporaryDirectories.splice(0).map((directory) => rm(directory, { force: true, recursive: true })));
});

describe('large inline base64 gate', () => {
  it('allows exactly 32 KiB and rejects one decoded byte more', () => {
    expect(findInlineBase64Violations(`const value = '${dataUri(MAX_INLINE_BASE64_BYTES)}'`, 'src/a.ts')).toEqual([]);

    const violations = findInlineBase64Violations(
      `const value = '${dataUri(MAX_INLINE_BASE64_BYTES + 1)}'`,
      'src/a.ts',
    );

    expect(violations).toMatchObject([
      {
        type: 'single',
        filePath: 'src/a.ts',
        decodedBytes: MAX_INLINE_BASE64_BYTES + 1,
        limitBytes: MAX_INLINE_BASE64_BYTES,
        mime: 'image/png',
      },
    ]);
  });

  it('detects an oversized data URI in CSS', () => {
    const violations = findInlineBase64Violations(
      `.hero { background-image: url(${dataUri(MAX_INLINE_BASE64_BYTES + 1)}); }`,
      'src/App.css',
    );

    expect(violations).toMatchObject([
      {
        type: 'single',
        filePath: 'src/App.css',
        decodedBytes: MAX_INLINE_BASE64_BYTES + 1,
      },
    ]);
  });

  it('allows exactly 128 KiB per file and rejects one decoded byte more', () => {
    const exactLimit = Array.from({ length: 4 }, (_, index) => `const value${index} = '${dataUri(32 * 1024, index + 1)}'`).join('\n');
    expect(findInlineBase64Violations(exactLimit, 'src/exact.ts')).toEqual([]);

    const overLimit = `${exactLimit}\nconst extra = '${dataUri(1)}'`;
    expect(findInlineBase64Violations(overLimit, 'src/over.ts')).toMatchObject([
      {
        type: 'file-total',
        filePath: 'src/over.ts',
        decodedBytes: MAX_INLINE_BASE64_BYTES_PER_FILE + 1,
        limitBytes: MAX_INLINE_BASE64_BYTES_PER_FILE,
      },
    ]);
  });

  it('detects a large bare resource base64 string', () => {
    const payload = pngBase64(MAX_INLINE_BASE64_BYTES + 1);
    const violations = findInlineBase64Violations(`export const image = \`${payload}\``, 'src/image.ts');

    expect(violations).toMatchObject([
      {
        type: 'single',
        kind: 'bare-base64',
        decodedBytes: MAX_INLINE_BASE64_BYTES + 1,
      },
    ]);
  });

  it('ignores ordinary strings and malformed base64-like values', () => {
    const code = `
      const token = 'abcdefghijklmnopqrstuvwxyz0123456789';
      const malformed = '${'a'.repeat(400)}!';
    `;

    expect(scanInlineBase64(code)).toEqual([]);
  });

  it('never stores or formats the base64 payload', () => {
    const payload = Buffer.alloc(MAX_INLINE_BASE64_BYTES + 1, 7).toString('base64');
    const code = `const value = 'data:application/octet-stream;base64,${payload}'`;
    const [violation] = findInlineBase64Violations(code, 'src/secret.ts');
    const output = formatInlineBase64Violation(violation, code);

    expect(JSON.stringify(violation)).not.toContain(payload.slice(0, 128));
    expect(output).not.toContain(payload.slice(0, 128));
    expect(output).toContain('src/secret.ts');
    expect(output).toContain('32 KiB');
  });

  it('fails a real Vite build without exposing the payload', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'inline-base64-gate-'));
    temporaryDirectories.push(root);
    await mkdir(path.join(root, 'src'));
    const payload = Buffer.alloc(MAX_INLINE_BASE64_BYTES + 1, 9).toString('base64');
    await writeFile(path.join(root, 'index.html'), '<script type="module" src="/src/main.js"></script>');
    await writeFile(path.join(root, 'src/main.js'), `const value = 'data:image/png;base64,${payload}'`);

    let buildError: unknown;
    try {
      await build({
        root,
        configFile: false,
        logLevel: 'silent',
        plugins: [blockLargeInlineBase64Plugin()],
        build: { write: false },
      });
    } catch (error) {
      buildError = error;
    }

    const message = buildError instanceof Error ? buildError.message : String(buildError);
    expect(message).toContain('[block-large-inline-base64]');
    expect(message).toContain('src/main.js');
    expect(message).not.toContain(payload.slice(0, 128));
  });
});
