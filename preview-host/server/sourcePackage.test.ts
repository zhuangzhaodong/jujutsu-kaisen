import { execFile } from 'node:child_process';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { afterEach, describe, expect, it } from 'vitest';
import {
  calculateSourceFingerprint,
  createSourcePackage,
} from './sourcePackage';

const execFileAsync = promisify(execFile);
const temporaryDirectories: string[] = [];

async function createProject(): Promise<string> {
  const projectRoot = await mkdtemp(
    join(tmpdir(), 'lingguang-source-package-'),
  );
  temporaryDirectories.push(projectRoot);
  await mkdir(join(projectRoot, '.local-preview'), { recursive: true });
  await mkdir(join(projectRoot, 'src'), { recursive: true });
  await writeFile(
    join(projectRoot, 'package.json'),
    '{"name":"demo"}\n',
    'utf8',
  );
  await writeFile(
    join(projectRoot, 'manifest.json'),
    '{"orientation":"portrait"}\n',
    'utf8',
  );
  await writeFile(
    join(projectRoot, 'src', 'App.tsx'),
    'export default 1;\n',
    'utf8',
  );
  await writeFile(
    join(projectRoot, '.local-preview', 'app.sqlite'),
    'private local data',
    'utf8',
  );
  await writeFile(
    join(projectRoot, 'flashapp-artifact.json'),
    '{"artifactId":"old"}\n',
    'utf8',
  );
  return projectRoot;
}

afterEach(async () => {
  await Promise.all(
    temporaryDirectories
      .splice(0)
      .map((directory) => rm(directory, { recursive: true, force: true })),
  );
});

describe('sourcePackage', () => {
  it('excludes local state and produces a stable source fingerprint', async () => {
    const projectRoot = await createProject();
    const packagePath = join(
      tmpdir(),
      `lingguang-package-${Date.now().toString()}.tar.gz`,
    );
    try {
      const before = await calculateSourceFingerprint(projectRoot);
      const result = await createSourcePackage(projectRoot, packagePath);
      const { stdout } = await execFileAsync('tar', ['-tzf', packagePath]);

      expect(result.fingerprint).toBe(before);
      expect(stdout).toContain('./package.json');
      expect(stdout).toContain('./manifest.json');
      expect(stdout).not.toContain('.local-preview');
      expect(stdout).not.toContain('flashapp-artifact.json');

      await writeFile(
        join(projectRoot, 'flashapp-artifact.json'),
        '{"artifactId":"new"}\n',
        'utf8',
      );
      expect(await calculateSourceFingerprint(projectRoot)).toBe(before);
      await writeFile(
        join(projectRoot, 'src', 'App.tsx'),
        'export default 2;\n',
        'utf8',
      );
      expect(await calculateSourceFingerprint(projectRoot)).not.toBe(before);
      expect((await readFile(packagePath)).byteLength).toBeGreaterThan(0);
    } finally {
      await rm(packagePath, { force: true });
    }
  });

  it('rejects a source tree containing a symbolic link', async () => {
    const projectRoot = await createProject();
    const { symlink } = await import('node:fs/promises');
    await symlink(
      join(projectRoot, 'package.json'),
      join(projectRoot, 'linked-package.json'),
    );

    await expect(calculateSourceFingerprint(projectRoot)).rejects.toThrow(
      '符号链接',
    );
  });
});
