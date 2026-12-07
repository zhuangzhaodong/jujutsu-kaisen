import { describe, expect, it } from 'vitest';
import { injectLocalPreviewRuntime } from './vite-plugin-local-preview-base';
import { rewriteSafeAreaEnvCss, rewriteSafeAreaEnvPlugin, rewriteSafeAreaEnvValue } from './vite-plugin-rewrite-safe-area-env';

describe('rewriteSafeAreaEnvPlugin', () => {
  it('rewrites all supported env values while preserving fallbacks and nested calc expressions', () => {
    expect(rewriteSafeAreaEnvValue('calc(env(safe-area-inset-top, 12px) + env(safe-area-inset-right))')).toBe(
      'calc(var(--flash-app-safe-area-inset-top, 12px) + var(--flash-app-safe-area-inset-right, 0px))',
    );
  });

  it('rewrites CSS declarations without touching unrelated env values', () => {
    const source = '.app { padding: env(safe-area-inset-top, 0px) env(titlebar-area-x, 4px); }';
    expect(rewriteSafeAreaEnvCss(source, 'src/App.css')).toBe(
      '.app { padding: var(--flash-app-safe-area-inset-top, 0px) env(titlebar-area-x, 4px); }',
    );
  });

  it('is active for both serve and build so local preview uses the production variable contract', () => {
    const plugin = rewriteSafeAreaEnvPlugin();
    expect(plugin.apply).toBeUndefined();
    expect(plugin.transform).toBeTypeOf('function');
    expect(plugin.generateBundle).toBeTypeOf('function');
  });
});

describe('local preview safe-area bridge', () => {
  it('injects the preview message bridge before the app-shell runtime', () => {
    const html = injectLocalPreviewRuntime('<head><script defer src="base.js"></script></head>');

    expect(html).toContain('LINGGUANG_PREVIEW_SAFE_AREA');
    expect(html).toContain('lingguang-preview-safe-area');
    expect(html).toContain('--flash-app-safe-area-inset-top');
    expect(html.indexOf('lingguang-preview-safe-area')).toBeLessThan(html.indexOf('/__lingguang__/base.js'));
  });
});
