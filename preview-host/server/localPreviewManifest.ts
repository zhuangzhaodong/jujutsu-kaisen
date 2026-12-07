import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { isAppOrientation, type AppOrientation } from '../../plugins/manifest-orientation';

export type LocalPreviewManifest = {
  orientation: AppOrientation;
};

export async function readLocalPreviewManifest(projectRoot: string): Promise<LocalPreviewManifest> {
  const manifestPath = join(projectRoot, 'manifest.json');
  const manifestContent = await readFile(manifestPath, 'utf8');
  let value: unknown;
  try {
    value = JSON.parse(manifestContent) as unknown;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`manifest.json 不是合法 JSON: ${message}`);
  }

  if (typeof value !== 'object' || value === null || !('orientation' in value) || !isAppOrientation(value.orientation)) {
    throw new Error('manifest.json 中的 orientation 必须填写 "portrait" 或 "landscape"。');
  }

  return { orientation: value.orientation };
}
