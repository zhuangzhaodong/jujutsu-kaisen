import { createRef } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { HostPreview } from './HostPreview';

describe('HostPreview chrome', () => {
  it('shows portrait fullscreen chrome including the Dynamic Island', () => {
    const markup = renderToStaticMarkup(
      <HostPreview
        appUrl="http://127.0.0.1:5174/"
        deviceId="standard"
        iframeRef={createRef<HTMLIFrameElement>()}
        orientation="portrait"
        surface="fullscreen"
      />,
    );

    expect(markup).toContain('system-time');
    expect(markup).toContain('12:00');
    expect(markup).toContain('dynamic-island');
    expect(markup).toContain('fullscreen-host-actions');
    expect(markup).toContain('home-indicator');
    expect(markup).not.toContain('<button');
    expect(markup).not.toContain('scale(');
    expect(markup).toContain('width:390px');
    expect(markup).toContain('height:844px');
  });

  it('omits only the Dynamic Island from landscape fullscreen chrome', () => {
    const markup = renderToStaticMarkup(
      <HostPreview
        appUrl="http://127.0.0.1:5174/"
        deviceId="standard"
        iframeRef={createRef<HTMLIFrameElement>()}
        orientation="landscape"
        surface="fullscreen"
      />,
    );

    expect(markup).toContain('system-time');
    expect(markup).not.toContain('dynamic-island');
    expect(markup).toContain('fullscreen-host-actions');
    expect(markup).toContain('home-indicator');
    expect(markup).toContain('width:844px');
    expect(markup).toContain('height:390px');
  });

  it('shows the non-interactive Feed host action overlay', () => {
    const markup = renderToStaticMarkup(
      <HostPreview appUrl="http://127.0.0.1:5174/" deviceId="standard" iframeRef={createRef<HTMLIFrameElement>()} orientation="portrait" surface="feed" />,
    );

    expect(markup).toContain('feed-host-actions');
    expect(markup).toContain('feed-host-action--mute');
    expect(markup).toContain('feed-host-action--fullscreen');
    expect(markup).toContain('全屏');
    expect(markup).not.toContain('<button');
    expect(markup).toContain('feed-author');
  });
});
