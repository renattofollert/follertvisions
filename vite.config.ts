import { journal } from './scripts/cuaderno.mjs';
import { getPublishedArticles } from './src/data/blog.js';
import tailwindcss from '@tailwindcss/vite';
import fs from 'fs';
import path from 'path';
import { defineConfig, type Plugin } from 'vite';

const ROOT_DIR = import.meta.dirname;

function cleanRoutesPlugin(): Plugin {
  const rewriteMap: Record<string, string> = {
    '/archivo': '/archivo.html',
    '/galeria': '/archivo.html',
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
        name: 'editorial-assets',
        transformIndexHtml: {
          order: 'pre',
          handler(html) {
            if (html.includes('<!--FV_JOURNAL-->')) return html.replace('<!--FV_JOURNAL-->', () => journal());
            if (!html.includes('<!--FV_COVER-->')) return html;
            const {portada} = JSON.parse(fs.readFileSync(path.join(ROOT_DIR,'contenido/fotos.json'),'utf8'));
            if (!portada.length) return html.replace('<!--FV_COVER-->','');
            const {src,alt,x,y} = portada[0];
            if (!/^\/(optimized\/images|fotos)\/[a-zA-Z0-9_-]+\.webp$/.test(src) ||
              !fs.existsSync(path.join(ROOT_DIR,'public',src))) throw new Error('Revisa la foto de portada');
            const safe = String(alt).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
            const prefix = src.replace(/-1600w.webp$/, '');
            const sizes = "(max-aspect-ratio: 3/4) 110vh, 100vw";
            const variants = (ext:string) => [640,960,1600].map(w=>prefix+'-'+w+'w.'+ext+' '+w+'w').join(', ');
            const responsive = src.startsWith('/optimized/') && src.endsWith('-1600w.webp');
            const source = responsive ? '<source type="image/avif" srcset="'+variants('avif')+'" sizes="'+sizes+'">' : '';
            const attrs = responsive ? ' srcset="'+variants('webp')+'" sizes="'+sizes+'"' : '';
            return html.replace('<!--FV_COVER-->',()=>'<picture>'+source+'<img src="'+src+'"'+attrs+' alt="'+safe+'" fetchpriority="high" style="object-position:'+Number(x)+'% '+Number(y)+'%"></picture>');
          }
        },
      },
      {
        name:'publication-only',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) return;
          const distDir = path.resolve(ROOT_DIR, 'dist');
          const fotos = path.join(distDir, 'fotos');
          const selected = fs.readFileSync(path.join(ROOT_DIR,'contenido/fotos.json'),'utf8') + JSON.stringify(getPublishedArticles().map(n => n.cover));
          if (fs.existsSync(fotos)) {
            for (const file of fs.readdirSync(fotos)) {
              if (!file.endsWith('.webp') || !selected.includes('/fotos/'+file+'"')) fs.rmSync(path.join(fotos,file),{recursive:true});
            }
          }
          const assets = path.join(distDir,'assets/aistudio');
          if (fs.existsSync(assets)) {
            for (const file of fs.readdirSync(assets)) {
              if (!/^logo-blanco-alta-calidad_05df61b3\.(webp|png)$/.test(file)) fs.rmSync(path.join(assets,file),{recursive:true});
            }
          }
          const images = path.join(distDir, 'optimized/images');
          for (const file of fs.readdirSync(images)) {
            if (/_179[0-9]{10}-/.test(file) || file.startsWith('perfil_renato_follert_7611-')) fs.unlinkSync(path.join(images,file));
          }
          const media = path.join(distDir,'media');
          if (fs.existsSync(media)) for (const file of fs.readdirSync(media)) {
            if (/^hero-(poster|reel)/.test(file)) fs.unlinkSync(path.join(media,file));
          }
          // La URL canónica en español necesita su propio HTML en Cloudflare.
          fs.copyFileSync(path.join(distDir,'portfolio.html'), path.join(distDir,'portafolio.html'));
          fs.copyFileSync(path.join(distDir,'archivo.html'), path.join(distDir,'galeria.html'));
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
