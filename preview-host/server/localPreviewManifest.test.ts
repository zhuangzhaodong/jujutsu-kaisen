import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { readLocalPreviewManifest } from './localPreviewManifest';

const temporaryDirectories: string[] = [];

async function createProject(manifest: unknown): Promise<string> {
  const projectRoot = await mkdtemp(join(tmpdir(), 'lingguang-preview-manifest-'));
  temporaryDirectories.push(projectRoot);
  await writeFile(join(projectRoot, 'manifest.json'), JSON.stringify(manifest), 'utf8');
  return projectRoot;
}

afterEach(async () => {
  await Promise.all(temporaryDirectories.splice(0).map((directory) => rm(directory, { recursive: true, force: true })));
});

describe('readLocalPreviewManifest', () => {
  it('returns the declared landscape orientation', async () => {
    const projectRoot = await createProject({ orientation: 'landscape' });

    await expect(readLocalPreviewManifest(projectRoot)).resolves.toEqual({
      orientation: 'landscape',
    });
  });

  it('rejects an unsupported orientation', async () => {
    const projectRoot = await createProject({ orientation: 'auto' });

    await expect(readLocalPreviewManifest(projectRoot)).rejects.toThrow('orientation 必须填写 "portrait" 或 "landscape"');
  });
});
