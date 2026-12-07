import type { Plugin } from 'vite'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { PREVIEW_SAFE_AREA_MESSAGE_TYPE } from '../preview-host/src/runtime/previewSafeArea'

const LOCAL_PREVIEW_BASE_PATH = '/__lingguang__/base.js'
const RUNTIME_MODE_SCRIPT =
  '<script>window.__LINGGUANG_RUNTIME_MODE__ = "app-shell";</script>'
const SAFE_AREA_BRIDGE_SCRIPT = `<script>
(function() {
  const MESSAGE_TYPE = ${JSON.stringify(PREVIEW_SAFE_AREA_MESSAGE_TYPE)};
  const STYLE_ID = 'lingguang-preview-safe-area';
  const DIRECTIONS = ['top', 'right', 'bottom', 'left'];

  function isValidInset(value) {
    return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 200;
  }

  function applyInsets(insets) {
    if (!insets || !DIRECTIONS.every(function(direction) { return isValidInset(insets[direction]); })) {
      return;
    }

    let style = document.getElementById(STYLE_ID);
    if (!style) {
      style = document.createElement('style');
      style.id = STYLE_ID;
      document.head.appendChild(style);
    }

    style.textContent = ':root {' +
      '--flash-app-safe-area-inset-top: ' + insets.top + 'px !important;' +
      '--flash-app-safe-area-inset-right: ' + insets.right + 'px !important;' +
      '--flash-app-safe-area-inset-bottom: ' + insets.bottom + 'px !important;' +
      '--flash-app-safe-area-inset-left: ' + insets.left + 'px !important;' +
      '--flash-app-safe-top: ' + insets.top + 'px !important;' +
      '}';
  }

  window.addEventListener('message', function(event) {
    const data = event && event.data;
    if (event.source !== window.parent || !data || data.type !== MESSAGE_TYPE) {
      return;
    }
    applyInsets(data.insets);
  });
})();
</script>`

function enableExplicitAppShellMode(source: string): string {
  const declaration = 'const isDev = '
  const start = source.indexOf(`${declaration}(() => {`)
  const end = source.indexOf('\nconst DEV_MOCK_IMAGE_URL', start)
  if (start < 0 || end < 0) {
    throw new Error('Unable to locate the online base.js dev-mode detector')
  }
  const detectionExpression = source.slice(start + declaration.length, end)
  return `${source.slice(0, start)}${declaration}window.__LINGGUANG_RUNTIME_MODE__ !== "app-shell" && ${detectionExpression}${source.slice(end)}`
}

export function injectLocalPreviewRuntime(html: string): string {
  return html.replace(
    /<script\b[^>]*\bsrc=["'][^"']*base(?:-[^"']*)?\.js["'][^>]*>\s*<\/script>/i,
    `${RUNTIME_MODE_SCRIPT}${SAFE_AREA_BRIDGE_SCRIPT}<script type="module" src="${LOCAL_PREVIEW_BASE_PATH}"></script>`,
  )
}

export function localPreviewBasePlugin(onlineBaseUrl: string): Plugin {
  let runtimeSource = ''

  return {
    name: 'local-preview-base',
    // Vitest starts a Vite server for transforms without embedding the Lingguang runtime.
    apply: (_config, { command }) => command === 'serve' && process.env['VITEST'] !== 'true',
    async configureServer(server) {
      try {
        const response = await fetch(onlineBaseUrl, { signal: AbortSignal.timeout(5000) })
        if (!response.ok) throw new Error(`HTTP ${String(response.status)}`)
        runtimeSource = enableExplicitAppShellMode(await response.text())
      } catch {
        const bundledBase = resolve(server.config.publicDir, 'base.js')
        runtimeSource = enableExplicitAppShellMode(await readFile(bundledBase, 'utf8'))
        server.config.logger.info('[local-preview] Using the bundled Lingguang runtime.')
      }

      server.middlewares.use((request, response, next) => {
        const requestUrl = new URL(request.url ?? '/', 'http://127.0.0.1')
        if (requestUrl.pathname !== LOCAL_PREVIEW_BASE_PATH) {
          next()
          return
        }
        response.statusCode = 200
        response.setHeader('Content-Type', 'text/javascript; charset=utf-8')
        response.setHeader('Cache-Control', 'no-store')
        response.end(runtimeSource)
      })
    },
    transformIndexHtml: injectLocalPreviewRuntime,
  }
}
