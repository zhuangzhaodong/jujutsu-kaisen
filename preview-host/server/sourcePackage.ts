import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  cp,
  lstat,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join, relative, resolve, sep } from 'node:path';

const EXCLUDED_DIRECTORIES = new Set([
  '.git',
  '.local-preview',
  'dist',
  'node_modules',
]);
const EXCLUDED_FILES = new Set(['.DS_Store', 'flashapp-artifact.json']);
const MAX_PACKAGE_BYTES = 50 * 1024 * 1024;

type SourceEntry = { absolutePath: string; relativePath: string };

function shouldExclude(relativePath: string, directory: boolean): boolean {
  const name = basename(relativePath);
  if (EXCLUDED_DIRECTORIES.has(name)) return true;
  if (!directory && EXCLUDED_FILES.has(name)) return true;
  if (!directory && (name.startsWith('.env') || /\.(?:key|pem)$/iu.test(name)))
    return true;
  if (!directory && /\.(?:tar|tar\.gz|tgz)$/iu.test(name)) return true;
  return false;
}

async function collectEntries(
  projectRoot: string,
  directory = projectRoot,
): Promise<SourceEntry[]> {
  const entries: SourceEntry[] = [];
  for (const name of (await readdir(directory)).sort((left, right) =>
    left.localeCompare(right),
  )) {
    const absolutePath = join(directory, name);
    const relativePath = relative(projectRoot, absolutePath)
      .split(sep)
      .join('/');
    const stats = await lstat(absolutePath);
    if (shouldExclude(relativePath, stats.isDirectory())) continue;
    if (stats.isSymbolicLink())
      throw new Error(`源码包含符号链接，无法安全打包: ${relativePath}`);
    if (stats.isDirectory()) {
      entries.push(...(await collectEntries(projectRoot, absolutePath)));
    } else if (stats.isFile()) {
      entries.push({ absolutePath, relativePath });
    }
  }
  return entries;
}

export async function calculateSourceFingerprint(
  projectRoot: string,
): Promise<string> {
  const hash = createHash('sha256');
  for (const entry of await collectEntries(resolve(projectRoot))) {
    hash.update(entry.relativePath);
    hash.update('\0');
    hash.update(await readFile(entry.absolutePath));
    hash.update('\0');
  }
  return `sha256:${hash.digest('hex')}`;
}

function runTar(stagingDirectory: string, outputPath: string): Promise<void> {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(
      process.platform === 'win32' ? 'tar.exe' : 'tar',
      ['-czf', outputPath, '-C', stagingDirectory, '.'],
      {
        stdio: ['ignore', 'pipe', 'pipe'],
      },
    );
    let output = '';
    child.stdout.setEncoding('utf8').on('data', (chunk: string) => {
      output += chunk;
    });
    child.stderr.setEncoding('utf8').on('data', (chunk: string) => {
      output += chunk;
    });
    child.once('error', reject);
    child.once('exit', (code) => {
      if (code === 0) resolvePromise();
      else
        reject(new Error(`tar 打包失败 (退出码 ${String(code)}):\n${output}`));
    });
  });
}

export async function createSourcePackage(
  projectRoot: string,
  outputPath: string,
): Promise<{ fingerprint: string; size: number }> {
  const resolvedRoot = resolve(projectRoot);
  const entries = await collectEntries(resolvedRoot);
  const rootNames = new Set(
    entries
      .filter((entry) => !entry.relativePath.includes('/'))
      .map((entry) => entry.relativePath),
  );
  for (const requiredName of ['manifest.json', 'package.json']) {
    if (!rootNames.has(requiredName))
      throw new Error(`源码缺少根目录文件: ${requiredName}`);
  }

  const temporaryRoot = await mkdtemp(
    join(tmpdir(), 'lingguang-release-package-'),
  );
  const stagingDirectory = join(temporaryRoot, 'source');
  try {
    await mkdir(stagingDirectory, { recursive: true });
    for (const entry of entries) {
      const destination = join(stagingDirectory, entry.relativePath);
      await mkdir(resolve(destination, '..'), { recursive: true });
      await cp(entry.absolutePath, destination, { preserveTimestamps: true });
    }
    await mkdir(resolve(outputPath, '..'), { recursive: true });
    await runTar(stagingDirectory, outputPath);
    const stats = await lstat(outputPath);
    if (stats.size === 0) throw new Error('生成的源码包为空');
    if (stats.size > MAX_PACKAGE_BYTES) {
      throw new Error(
        `源码包大小 ${String(stats.size)} 字节，超过平台 50MB 限制`,
      );
    }
    return {
      fingerprint: await calculateSourceFingerprint(resolvedRoot),
      size: stats.size,
    };
  } finally {
    await rm(temporaryRoot, { recursive: true, force: true });
  }
}
