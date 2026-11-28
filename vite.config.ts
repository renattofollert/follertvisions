import tailwindcss from '@tailwindcss/vite';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      tailwindcss(),
      {
        name: 'inject-arte-bubble',
        transformIndexHtml: {
          order: 'pre',
          handler(html: string, ctx: {filename: string}) {
            let output = html;
            if (ctx.filename.endsWith('index.html') && !output.includes('/src/arte-bubble.js')) {
              output = output.replace('</body>', '<script type="module" src="/src/arte-bubble.js"></script>\n  </body>');
            }
            if (ctx.filename.endsWith('index.html') || ctx.filename.endsWith('arte.html') || ctx.filename.endsWith('archivo.html')) {
              output = output.replaceAll('/archivo.html', '/archivo');
              output = output.replaceAll('/arte.html', '/arte');
              if (!output.includes('/src/perf.js')) {
                output = output.replace('</body>', '<script type="module" src="/src/perf.js"></script>\n  </body>');
              }
            }
            return output;
          },
        },
      },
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
        },
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});