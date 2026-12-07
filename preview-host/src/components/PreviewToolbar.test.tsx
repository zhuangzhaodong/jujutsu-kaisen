import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { PreviewToolbar } from './PreviewToolbar';

const callbacks = {
  onDeviceChange: vi.fn(),
  onOrientationChange: vi.fn(),
  onRefresh: vi.fn(),
  onSurfaceChange: vi.fn(),
};

describe('PreviewToolbar', () => {
  it('renders the compact controls requested for portrait fullscreen', () => {
    const markup = renderToStaticMarkup(<PreviewToolbar {...callbacks} deviceId="standard" orientation="portrait" surface="fullscreen" />);

    expect(markup).toContain('App 全屏');
    expect(markup).toContain('灵光圈 Feed');
    expect(markup).toContain('Web');
    expect(markup).toContain('紧凑屏');
    expect(markup).toContain('标准屏');
    expect(markup).toContain('大屏');
    expect(markup).toContain('转横屏');
    expect(markup.indexOf('转横屏')).toBeLessThan(markup.indexOf('刷新'));
    expect(markup).not.toContain('390 × 844');
    expect(markup).not.toContain('退出沉浸');
  });

  it('changes the rotate label for landscape fullscreen', () => {
    const markup = renderToStaticMarkup(<PreviewToolbar {...callbacks} deviceId="standard" orientation="landscape" surface="fullscreen" />);

    expect(markup).toContain('转竖屏');
    expect(markup).not.toContain('转横屏');
  });

  it('hides device and orientation controls for Web', () => {
    const markup = renderToStaticMarkup(<PreviewToolbar {...callbacks} deviceId="standard" orientation="portrait" surface="web" />);

    expect(markup).not.toContain('选择预览机型');
    expect(markup).not.toContain('转横屏');
    expect(markup).not.toContain('转竖屏');
    expect(markup).toContain('刷新应用预览');
  });
});
