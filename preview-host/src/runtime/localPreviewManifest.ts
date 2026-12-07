import { isAppOrientation, type AppOrientation } from '../../../plugins/manifest-orientation';

export type { AppOrientation } from '../../../plugins/manifest-orientation';

type LocalPreviewManifest = {
  orientation: AppOrientation;
};

export async function loadLocalPreviewManifest(): Promise<LocalPreviewManifest> {
  const response = await fetch('/__lingguang__/manifest');
  if (!response.ok) {
    throw new Error(`读取 manifest.json 失败 (${String(response.status)})`);
  }

  const value: unknown = await response.json();
  if (typeof value !== 'object' || value === null || !('orientation' in value) || !isAppOrientation(value.orientation)) {
    throw new Error('本地预览 Manifest 返回了无效的 orientation');
  }

  return { orientation: value.orientation };
}
