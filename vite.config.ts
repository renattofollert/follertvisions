import tailwindcss from '@tailwindcss/vite';
import fs from 'fs';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';

function cleanRoutesPlugin(): Plugin {
  const rewriteMap: Record<string, string> = {
    '/archivo': '/archivo.html',
    '/arte': '/arte.html',
    '/portafolio': '/portfolio.html',
    '/portfolio': '/portfolio.html',
  };

  const applyRewrite = (reqUrl: string | undefined): string | undefined => {
    if (!reqUrl) return reqUrl;
    const [pathname, search] = reqUrl.split('?');
    const normalized = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
    const mapped = rewriteMap[normalized];
    if (!mapped) return reqUrl;
    return search ? `${mapped}?${search}` : mapped;
  };

  return {
    name: 'clean-routes-and-injections',
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        req.url = applyRewrite(req.url);
        next();
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, _res, next) => {
        req.url = applyRewrite(req.url);
        next();
      });
    },
    transformIndexHtml: {
      order: 'pre',
      handler(html: string, ctx: {filename: string}) {
        let output = html;
        if (ctx.filename.endsWith('index.html') && !output.includes('/src/preloader.js')) {
          output = output.replace(
            '</body>',
            '    <script type="module" src="/src/preloader.js"></script>\n  </body>'
          );
        }
        if (ctx.filename.endsWith('index.html') && !output.includes('/src/arte-bubble.js')) {
          output = output.replace(
            '</body>',
            '    <script type="module" src="/src/arte-bubble.js"></script>\n  </body>'
          );
        }
        if (ctx.filename.endsWith('index.html') && !output.includes('/src/section-indicator.js')) {
          output = output.replace(
            '</body>',
            '    <script type="module" src="/src/section-indicator.js"></script>\n  </body>'
          );
        }
        if (ctx.filename.endsWith('index.html') && !output.includes('/src/selected-work.js')) {
          output = output.replace(
            '</body>',
            '    <script type="module" src="/src/selected-work.js"></script>\n  </body>'
          );
        }
        if (ctx.filename.endsWith('index.html') && !output.includes('/src/authority-strip.js')) {
          output = output.replace(
            '</body>',
            '    <script type="module" src="/src/authority-strip.js"></script>\n  </body>'
          );
        }
        if (ctx.filename.endsWith('index.html') && !output.includes('/src/statement-refine.js')) {
          output = output.replace(
            '</body>',
            '    <script type="module" src="/src/statement-refine.js"></script>\n  </body>'
          );
        }
        if (ctx.filename.endsWith('index.html') && !output.includes('/src/sheet-motion.js')) {
          output = output.replace(
            '</body>',
            '    <script type="module" src="/src/sheet-motion.js"></script>\n  </body>'
          );
        }
        if (
          ctx.filename.endsWith('index.html') ||
          ctx.filename.endsWith('arte.html') ||
          ctx.filename.endsWith('archivo.html') ||
          ctx.filename.endsWith('portfolio.html')
        ) {
          if (!output.includes('/src/perf.js')) {
            output = output.replace(
              '</body>',
              '    <script type="module" src="/src/perf.js"></script>\n  </body>'
            );
          }
        }
        return output;
      },
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [
      tailwindcss(),
      cleanRoutesPlugin(),
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      rollupOptions: {
        input: {
          main: path.resolve(__dirname, 'index.html'),
          archivo: path.resolve(__dirname, 'archivo.html'),
          arte: path.resolve(__dirname, 'arte.html'),
          portfolio: path.resolve(__dirname, 'portfolio.html'),
        },
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
