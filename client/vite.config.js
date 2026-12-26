import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const siteUrl = (process.env.VITE_SITE_URL || '').trim().replace(/\/+$/, '')

function seoHtmlPlugin() {
  return {
    name: 'midas-touch-seo',
    transformIndexHtml(html) {
      const basePath = (process.env.VITE_BASE_PATH || '/').replace(/\/+$/, '')
      const originWithBase = siteUrl
        ? `${siteUrl}${basePath === '/' ? '' : basePath}`
        : ''
      const ogImageUrl = originWithBase
        ? `${originWithBase}/assets/og-image.webp`
        : `${basePath || ''}/assets/og-image.webp`
      const canonicalTag = originWithBase
        ? `<link rel="canonical" href="${originWithBase}/" />\n    <meta property="og:url" content="${originWithBase}/" />`
        : '<!-- Set VITE_SITE_URL at build time to inject canonical and og:url -->'

      return html
        .replaceAll('__SEO_CANONICAL_AND_OG_URL__', canonicalTag)
        .replaceAll('__SEO_OG_IMAGE__', ogImageUrl)
        .replaceAll(
          '__SEO_JSON_LD_URL_LINE__',
          originWithBase ? `"url": "${originWithBase}/",` : ''
        )
    },
    generateBundle() {
      const basePath = (process.env.VITE_BASE_PATH || '/').replace(/\/+$/, '')
      const originWithBase = siteUrl
        ? `${siteUrl}${basePath === '/' ? '' : basePath}`
        : ''
      const sitemapLines = [
        'User-agent: *',
        'Allow: /',
        'Disallow: /admin',
        'Disallow: /api/',
      ]
      if (originWithBase) {
        sitemapLines.push('', `Sitemap: ${originWithBase}/sitemap.xml`)
        const today = new Date().toISOString().slice(0, 10)
        this.emitFile({
          type: 'asset',
          fileName: 'sitemap.xml',
          source: `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${originWithBase}/</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>
`,
        })
      }
      this.emitFile({
        type: 'asset',
        fileName: 'robots.txt',
        source: `${sitemapLines.join('\n')}\n`,
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  base: process.env.VITE_BASE_PATH || '/',
  plugins: [
    react(),
    tailwindcss(),
    seoHtmlPlugin(),
  ],
  server: {
    port: 3000,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
})
