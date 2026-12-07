import { createRef } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { PreviewFrame } from './PreviewFrame';

describe('PreviewFrame header and controls', () => {
  it('omits the app URL field and legacy eyebrow text', () => {
    const markup = renderToStaticMarkup(
      <PreviewFrame
        appUrl="http://127.0.0.1:5174/"
        deviceId="standard"
        iframeRef={createRef<HTMLIFrameElement>()}
        orientation="portrait"
        runtimeStatus="运行时已连接"
        surface="fullscreen"
        onDeviceChange={vi.fn()}
        onOrientationChange={vi.fn()}
        onRefresh={vi.fn()}
        onSurfaceChange={vi.fn()}
      />,
    );

    expect(markup).not.toContain('app-preview-url');
    expect(markup).not.toContain('LOCAL APP-SHELL · V1');
    expect(markup).not.toContain('App 全屏 · 标准屏 · 竖屏');
    expect(markup).toContain('reload-app-preview');
  });
});
