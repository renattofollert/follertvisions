import tailwindcss from '@tailwindcss/vite';
import fs from 'fs';
import path from 'path';
import { defineConfig, type Plugin } from 'vite';

const ROOT_DIR = import.meta.dirname;

function cleanRoutesPlugin(): Plugin {
  const rewriteMap: Record<string, string> = {
    '/archivo': '/archivo.html',
    '/arte': '/arte.html',
    '/portafolio': '/portfolio.html',
    '/portfolio': '/portfolio.html',
    '/blog': '/blog.html',
  };

  const applyRewrite = (reqUrl: string | undefined): string | undefined => {
    if (!reqUrl) return reqUrl;
    const [pathname, search] = reqUrl.split('?');
    const normalized =
      pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
    const mapped = rewriteMap[normalized];
    if (!mapped) return reqUrl;
    return search ? `${mapped}?${search}` : mapped;
  };

  return {
    name: 'clean-routes-plugin',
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
          if (error) return;
          const distDir = path.resolve(ROOT_DIR, 'dist');
          const srcAssets = path.resolve(ROOT_DIR, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }
          const rootRedirects = path.resolve(ROOT_DIR, '_redirects');
          if (fs.existsSync(distDir) && fs.existsSync(rootRedirects)) {
            fs.copyFileSync(rootRedirects, path.resolve(distDir, '_redirects'));
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(ROOT_DIR, '.'),
      },
    },
    build: {
      rollupOptions: {
        input: {
          main: path.resolve(ROOT_DIR, 'index.html'),
          archivo: path.resolve(ROOT_DIR, 'archivo.html'),
          arte: path.resolve(ROOT_DIR, 'arte.html'),
          portfolio: path.resolve(ROOT_DIR, 'portfolio.html'),
          blog: path.resolve(ROOT_DIR, 'blog.html'),
        },
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
