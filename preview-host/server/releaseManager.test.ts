import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { ReleaseManager, type ReleaseJob } from './releaseManager';

const temporaryDirectories: string[] = [];

async function waitForTerminal(
  manager: ReleaseManager,
  jobId: string,
): Promise<ReleaseJob> {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const job = manager.getJob(jobId);
    if (
      job !== undefined &&
      ['FAILED', 'PASS', 'TIMEOUT', 'UNKNOWN'].includes(job.status)
    )
      return job;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  throw new Error('release job did not finish');
}

afterEach(async () => {
  await Promise.all(
    temporaryDirectories
      .splice(0)
      .map((directory) => rm(directory, { recursive: true, force: true })),
  );
});

describe('ReleaseManager', () => {
  it('checks and packages preview and formal submissions independently', async () => {
    const projectRoot = await mkdtemp(
      join(tmpdir(), 'lingguang-release-manager-'),
    );
    temporaryDirectories.push(projectRoot);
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
    const releasedPackages: string[] = [];
    const releasePreviews: boolean[] = [];
    const jobResults = [
      {
        artifactId: 'flashapp-0123456789abcdef',
        artifactVersion: '1',
        name: '本地发布测试',
        packageUrl: 'https://example.com/preview',
        status: 'PASS',
      },
      {
        artifactId: 'flashapp-0123456789abcdef',
        artifactVersion: '2',
        name: '本地发布测试',
        packageUrl: 'https://example.com/formal',
        status: 'PASS',
      },
    ];
    let queryIndex = 0;
    let qualityCheckCount = 0;
    const manager = new ReleaseManager(projectRoot, {
      clientFactory: () => ({
        query() {
          const result = jobResults[queryIndex];
          queryIndex += 1;
          if (result === undefined) throw new Error('unexpected query');
          return Promise.resolve(result);
        },
        release(packagePath, options) {
          releasedPackages.push(packagePath);
          releasePreviews.push(options.preview);
          return Promise.resolve({
            instanceId: `instance-${String(releasedPackages.length)}`,
          });
        },
      }),
      loadToken: () => Promise.resolve('test-token'),
      pollIntervalMs: 1,
      pollTimeoutMs: 100,
      runQualityCheck: (_root, onOutput) => {
        qualityCheckCount += 1;
        onOutput('quality check output\n');
        return Promise.resolve();
      },
    });
    await manager.initialize();

    const preview = await waitForTerminal(
      manager,
      (await manager.startPreview()).id,
    );
    expect(preview.status).toBe('PASS');
    expect(preview.logs).toContain('quality check output');
    expect((await manager.context()).formalEnabled).toBe(true);

    await writeFile(join(projectRoot, 'new-source.ts'), 'export {};\n', 'utf8');
    const formal = await waitForTerminal(
      manager,
      (await manager.startFormal()).id,
    );
    expect(formal.status).toBe('PASS');
    expect(formal.logs).toContain('quality check output');
    expect(qualityCheckCount).toBe(2);
    expect(releasedPackages).toHaveLength(2);
    expect(releasedPackages[1]).not.toBe(releasedPackages[0]);
    expect(releasePreviews).toEqual([true, false]);
    expect(
      JSON.parse(
        await readFile(join(projectRoot, 'flashapp-artifact.json'), 'utf8'),
      ),
    ).toEqual({
      artifactId: 'flashapp-0123456789abcdef',
      environment: 'pre',
      schemaVersion: 1,
    });
  });

  it('allows a formal release without a prior preview', async () => {
    const projectRoot = await mkdtemp(
      join(tmpdir(), 'lingguang-release-manager-change-'),
    );
    temporaryDirectories.push(projectRoot);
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
    const releaseOptions: Array<{ artifactId?: string; preview: boolean }> = [];
    let qualityCheckCount = 0;
    const manager = new ReleaseManager(projectRoot, {
      clientFactory: () => ({
        query() {
          return Promise.resolve({
            artifactId: 'flashapp-0123456789abcdef',
            artifactVersion: '1',
            name: '测试',
            packageUrl: 'https://example.com',
            status: 'PASS',
          });
        },
        release(_packagePath, options) {
          releaseOptions.push(options);
          return Promise.resolve({ instanceId: 'instance-1' });
        },
      }),
      loadToken: () => Promise.resolve('test-token'),
      pollIntervalMs: 1,
      pollTimeoutMs: 100,
      runQualityCheck: () => {
        qualityCheckCount += 1;
        return Promise.resolve();
      },
    });
    await manager.initialize();
    expect((await manager.context()).formalEnabled).toBe(true);

    const formal = await waitForTerminal(
      manager,
      (await manager.startFormal()).id,
    );
    expect(formal.status).toBe('PASS');
    expect(qualityCheckCount).toBe(1);
    expect(releaseOptions).toEqual([{ preview: false }]);
  });
});
