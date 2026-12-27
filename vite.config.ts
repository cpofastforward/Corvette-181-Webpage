import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  const rawSiteUrl = (process.env.VITE_SITE_URL || '').trim().replace(/\/+$/, '');
  const publicSiteUrl =
    /^https?:\/\//i.test(rawSiteUrl) && !rawSiteUrl.includes('ais-dev-')
      ? rawSiteUrl
      : '';

  return {
    plugins: [
      react(),
      tailwindcss(),
      // When VITE_SITE_URL is set (e.g. https://yourdomain.com), upgrade social
      // share image and canonical URLs in the built HTML to full absolute URLs
      // for static social media crawlers that do not execute JavaScript.
      {
        name: 'resolve-social-share-urls',
        transformIndexHtml(html: string): string {
          if (!publicSiteUrl) return html;
          const absImage = `${publicSiteUrl}/images/cover-corvette.jpg`;
          const absCanonical = `${publicSiteUrl}/`;
          let transformed = html
            .replaceAll('content="/images/cover-corvette.jpg"', `content="${absImage}"`)
            .replaceAll('href="/images/cover-corvette.jpg"', `href="${absImage}"`)
            .replaceAll('"image": "/images/cover-corvette.jpg"', `"image": "${absImage}"`);
          if (!transformed.includes('rel="canonical"')) {
            transformed = transformed.replace(
              `<link rel="image_src" href="${absImage}" />`,
              `<link rel="canonical" href="${absCanonical}" />\n  <link rel="image_src" href="${absImage}" />`,
            );
          }
          if (!transformed.includes('property="og:url"')) {
            transformed = transformed.replace(
              '<meta property="og:site_name" content="Corvette-181" />',
              `<meta property="og:site_name" content="Corvette-181" />\n  <meta property="og:url" content="${absCanonical}" />`,
            );
          }
          if (absImage.startsWith('https://') && !transformed.includes('og:image:secure_url')) {
            transformed = transformed.replace(
              `<meta property="og:image:url" content="${absImage}" />`,
              `<meta property="og:image:url" content="${absImage}" />\n  <meta property="og:image:secure_url" content="${absImage}" />`,
            );
          }
          return transformed;
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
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
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
