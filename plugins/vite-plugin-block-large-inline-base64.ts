import fs from 'node:fs/promises';
import path from 'node:path';
import fg from 'fast-glob';
import type { OutputAsset, OutputChunk } from 'rollup';
import type { Plugin } from 'vite';

export const MAX_INLINE_BASE64_BYTES = 32 * 1024;
export const MAX_INLINE_BASE64_BYTES_PER_FILE = 128 * 1024;

const SOURCE_PATTERNS = [
  'src/**/*.{ts,tsx,js,jsx,mjs,cjs,css,scss,less,json,html,svg}',
  'public/**/*.{ts,tsx,js,jsx,mjs,cjs,css,scss,less,json,html,svg}',
  'index.html',
];
const SOURCE_IGNORES = ['public/base.js', '**/*.map'];
const DATA_URI_PATTERN = /data:([a-z][a-z0-9.+-]*\/[a-z0-9.+-]+)(?:;[^,;]*)*;base64,([A-Za-z0-9+/]+={0,2})/gi;
const BARE_BASE64_PATTERN = /(['"`])([A-Za-z0-9+/]{256,}={0,2})\1/g;

export type InlineBase64Atom = {
  start: number;
  end: number;
  decodedBytes: number;
  kind: 'data-uri' | 'bare-base64';
  mime?: string;
};

export type InlineBase64Violation = {
  type: 'single' | 'file-total';
  filePath: string;
  start?: number;
  decodedBytes: number;
  limitBytes: number;
  kind?: InlineBase64Atom['kind'];
  mime?: string;
};

function decodedByteLength(payload: string): number | null {
  if (payload.length === 0 || payload.length % 4 === 1) return null;
  const padding = payload.endsWith('==') ? 2 : payload.endsWith('=') ? 1 : 0;
  return Math.floor((payload.length * 3) / 4) - padding;
}

function startsWith(bytes: Buffer, expected: number[]): boolean {
  return expected.every((value, index) => bytes[index] === value);
}

function looksLikeResource(payload: string): boolean {
  const head = Buffer.from(payload.slice(0, 128), 'base64');
  const ascii = head.toString('ascii');

  return (
    startsWith(head, [0x89, 0x50, 0x4e, 0x47]) ||
    startsWith(head, [0xff, 0xd8, 0xff]) ||
    ascii.startsWith('GIF87a') ||
    ascii.startsWith('GIF89a') ||
    (ascii.startsWith('RIFF') && (ascii.slice(8, 12) === 'WEBP' || ascii.slice(8, 12) === 'WAVE')) ||
    ascii.startsWith('OggS') ||
    ascii.startsWith('ID3') ||
    ascii.startsWith('%PDF-') ||
    ascii.startsWith('wOFF') ||
    ascii.startsWith('wOF2') ||
    ascii.startsWith('OTTO') ||
    ascii.startsWith('\u0000asm') ||
    ascii.startsWith('glTF') ||
    ascii.startsWith('PK\u0003\u0004') ||
    (head.length >= 8 && ascii.slice(4, 8) === 'ftyp')
  );
}

export function scanInlineBase64(code: string): InlineBase64Atom[] {
  const atoms: InlineBase64Atom[] = [];
  const occupiedRanges: Array<[number, number]> = [];

  for (const match of code.matchAll(DATA_URI_PATTERN)) {
    const payload = match[2];
    const start = match.index;
    if (!payload || start === undefined) continue;
    const decodedBytes = decodedByteLength(payload);
    if (decodedBytes === null) continue;

    const end = start + match[0].length;
    occupiedRanges.push([start, end]);
    atoms.push({
      start,
      end,
      decodedBytes,
      kind: 'data-uri',
      mime: match[1]?.toLowerCase(),
    });
  }

  for (const match of code.matchAll(BARE_BASE64_PATTERN)) {
    const payload = match[2];
    const matchStart = match.index;
    if (!payload || matchStart === undefined) continue;
    const payloadOffset = match[0].indexOf(payload);
    const start = matchStart + payloadOffset;
    const end = start + payload.length;
    if (occupiedRanges.some(([rangeStart, rangeEnd]) => start >= rangeStart && start < rangeEnd)) continue;

    const decodedBytes = decodedByteLength(payload);
    if (decodedBytes === null) continue;
    if (decodedBytes <= MAX_INLINE_BASE64_BYTES && !looksLikeResource(payload)) continue;

    atoms.push({ start, end, decodedBytes, kind: 'bare-base64' });
  }

  return atoms.sort((left, right) => left.start - right.start);
}

export function findInlineBase64Violations(code: string, filePath: string): InlineBase64Violation[] {
  const atoms = scanInlineBase64(code);
  const violations: InlineBase64Violation[] = atoms
    .filter((atom) => atom.decodedBytes > MAX_INLINE_BASE64_BYTES)
    .map((atom) => ({
      type: 'single',
      filePath,
      start: atom.start,
      decodedBytes: atom.decodedBytes,
      limitBytes: MAX_INLINE_BASE64_BYTES,
      kind: atom.kind,
      mime: atom.mime,
    }));
  const totalBytes = atoms.reduce((total, atom) => total + atom.decodedBytes, 0);

  if (totalBytes > MAX_INLINE_BASE64_BYTES_PER_FILE) {
    violations.push({
      type: 'file-total',
      filePath,
      decodedBytes: totalBytes,
      limitBytes: MAX_INLINE_BASE64_BYTES_PER_FILE,
    });
  }

  return violations;
}

function computeLineCol(code: string, index: number) {
  let line = 1;
  let column = 1;
  for (let offset = 0; offset < index && offset < code.length; offset++) {
    if (code.charCodeAt(offset) === 10) {
      line++;
      column = 1;
    } else {
      column++;
    }
  }
  return { line, column };
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes % 1024 === 0 ? 0 : 2)} KiB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MiB`;
}

export function formatInlineBase64Violation(violation: InlineBase64Violation, code: string): string {
  if (violation.type === 'file-total') {
    return (
      `同一文件内联 base64 解码后合计 ${formatBytes(violation.decodedBytes)}，` +
      `超过 ${formatBytes(violation.limitBytes)} 上限\n     文件: ${violation.filePath}`
    );
  }

  const loc = computeLineCol(code, violation.start ?? 0);
  const resourceType = violation.mime ? `，类型: ${violation.mime}` : '';
  return (
    `单个内联 base64 解码后为 ${formatBytes(violation.decodedBytes)}，` +
    `超过 ${formatBytes(violation.limitBytes)} 上限${resourceType}\n` +
    `     文件: ${violation.filePath}\n     位置: ${loc.line}:${loc.column}`
  );
}

function outputText(output: OutputAsset | OutputChunk): string | null {
  if (output.type === 'chunk') return output.code;
  if (!/\.(?:css|html|js|mjs|cjs)$/i.test(output.fileName)) return null;
  return typeof output.source === 'string' ? output.source : Buffer.from(output.source).toString('utf8');
}

export function blockLargeInlineBase64Plugin(): Plugin {
  let root = '';

  return {
    name: 'block-large-inline-base64',
    enforce: 'pre',
    apply: 'build',

    configResolved(config) {
      root = config.root;
    },

    async buildStart() {
      if (!root) return;
      const sourceFiles = await fg(SOURCE_PATTERNS, {
        cwd: root,
        absolute: true,
        onlyFiles: true,
        followSymbolicLinks: false,
        ignore: SOURCE_IGNORES,
      });
      const errors: Array<{ code: string; violation: InlineBase64Violation }> = [];

      for (const filePath of sourceFiles.sort()) {
        const code = await fs.readFile(filePath, 'utf8');
        const relativePath = path.relative(root, filePath).split(path.sep).join('/');
        errors.push(
          ...findInlineBase64Violations(code, relativePath).map((violation) => ({ code, violation })),
        );
      }
      if (!errors.length) return;

      const first = errors[0];
      const firstLoc = computeLineCol(first.code, first.violation.start ?? 0);
      this.error({
        message:
          `[block-large-inline-base64] 构建失败: 发现 ${errors.length} 项超限的内联 base64\n` +
          `错误:\n${errors.map((error, index) => `  ${index + 1}. ${formatInlineBase64Violation(error.violation, error.code)}`).join('\n')}\n\n` +
          '提示: 请将资源保存为 src/assets 或 public 下的独立文件，并通过 import 或文件路径引用。',
        loc: {
          file: first.violation.filePath,
          line: firstLoc.line,
          column: firstLoc.column,
        },
      });
    },

    generateBundle(_options, bundle) {
      for (const output of Object.values(bundle)) {
        const code = outputText(output);
        if (code === null) continue;
        const singleViolations = findInlineBase64Violations(code, output.fileName).filter(
          (violation) => violation.type === 'single',
        );
        if (!singleViolations.length) continue;

        this.error({
          message:
            `[block-large-inline-base64] 构建失败: 构建产物中发现 ${singleViolations.length} 个超限的内联 base64\n` +
            `错误:\n${singleViolations.map((violation, index) => `  ${index + 1}. ${formatInlineBase64Violation(violation, code)}`).join('\n')}\n\n` +
            '提示: 请将资源保存为独立文件引用，不要将大体积资源内联到 JS、CSS 或 HTML。',
        });
      }
    },
  };
}
