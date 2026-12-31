import type { ManifestOptions } from 'vite-plugin-pwa'

export const pwaStaticAssetPatterns: string[] = [
  '**/*.{js,css,html,ico,png,svg,webmanifest,woff,woff2,ttf}',
  // precache overview flags because they are core list context
  'images/overview/**/*',
]

export const pwaStaticAssetIgnores: string[] = [
  // keep plate images out of the install-time cache
  'images/detail/**/*',
]

export const detailImageCacheName = 'plate-atlas-detail-images'

export const pwaManifest: Partial<ManifestOptions> = {
  name: 'Plate Atlas',
  short_name: 'Plate Atlas',
  description: 'A mobile-friendly atlas of international vehicle registration plates',
  theme_color: '#17131b',
  background_color: '#17131b',
  display: 'standalone',
  orientation: 'portrait-primary',
  scope: '/plate-atlas/',
  start_url: '/plate-atlas/overview',
  // change the icon URLs when the artwork changes so installed apps detect the update
  icons: [
    {
      src: '/plate-atlas/pwa-192x192-v2.png',
      sizes: '192x192',
      type: 'image/png',
      purpose: 'any',
    },
    {
      src: '/plate-atlas/pwa-512x512-v2.png',
      sizes: '512x512',
      type: 'image/png',
      purpose: 'any',
    },
    {
      src: '/plate-atlas/pwa-maskable-512x512-v2.png',
      sizes: '512x512',
      type: 'image/png',
      purpose: 'maskable',
    },
  ],
}
