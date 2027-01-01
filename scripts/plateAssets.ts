import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Plugin } from 'vite'
import { files, readDetails } from './data'

const publicDir = fileURLToPath(new URL('../public/', import.meta.url))

export function photoInventory() {
  const inventory: Record<string, string[]> = {}
  for (const code of files('countries/en')) {
    const details = readDetails(code)
    const groups = Array.isArray(details) ? details : (details.examples ?? [])
    const paths = groups.flatMap((group) =>
      group.images.flatMap(({ thumbLocal, fullSizeLocal }) => [thumbLocal, fullSizeLocal]),
    )
    const images = paths.filter((path): path is string => !!path)
    if (images.length) inventory[code] = [...new Set(images)]
  }
  return inventory
}

async function prepareFonts() {
  const { compress } = await import('woff2-encoder')
  const fonts = fileURLToPath(new URL('../src/assets/fonts/Rubik/', import.meta.url))
  const output = fileURLToPath(new URL('../node_modules/.tmp/plate-atlas-fonts', import.meta.url))
  mkdirSync(output, { recursive: true })
  for (const name of readdirSync(fonts).filter((name) => name.endsWith('.ttf'))) {
    const encoded = await compress(readFileSync(join(fonts, name)))
    writeFileSync(join(output, name.replace('.ttf', '.woff2')), encoded)
  }
  return output
}

export function plateAssets(): Plugin {
  const photos = photoInventory()
  const revisions: Record<string, string> = {}
  const sizes: Record<string, [number, number?]> = {}
  const assets = new Map<string, string | Buffer>()
  let building = false
  return {
    name: 'plate-assets',
    async config(_, { mode, command }) {
      building = command === 'build'
      const define = {
        __COUNTRY_IMAGES__: photos,
        __IMAGE_REVISIONS__: revisions,
        __PHOTO_SIZES__: sizes,
      }
      const resolve = { alias: { '@rubik': await prepareFonts() } }
      if (mode === 'test') return { define, resolve }
      const { default: sharp } = await import('sharp')
      const flags = join(publicDir, 'images/overview')
      const entries = readdirSync(flags).map((name) => [
        name,
        readFileSync(join(flags, name)).toString('base64'),
      ])
      assets.set('flags.json', JSON.stringify(Object.fromEntries(entries)))

      for (const path of new Set(Object.values(photos).flat())) {
        const image = readFileSync(join(publicDir, path))
        sizes[path] = [image.length]
        revisions[path] = createHash('sha256').update(image).digest('hex').slice(0, 16)
        // preserve scalable artwork and avoid downloading two versions of small originals
        if (image.length < 32000 || path.endsWith('.svg')) continue
        // some mirrored JPEGs have nonstandard scan markers but decode correctly
        const thumb = await sharp(image, { failOn: 'error' })
          .rotate()
          .resize(1024, 700, { fit: 'inside', withoutEnlargement: true })
          .webp({ quality: 82 })
          .toBuffer()
        if (thumb.length >= image.length) continue
        const fileName = path + '.thumb.webp'
        sizes[path][1] = thumb.length
        assets.set(fileName, thumb)
      }
      return { define, resolve }
    },
    configureServer(server) {
      // serve the same compact images in development without writing to public
      server.middlewares.use((request, response, next) => {
        const path = request.url?.split('?')[0].slice(1)
        const thumbnail = path?.endsWith('.thumb.webp') && assets.get(path)
        if (!thumbnail) return next()
        response.setHeader('Content-Type', 'image/webp')
        response.end(thumbnail)
      })
    },
    buildStart() {
      if (!building) return
      for (const [fileName, source] of assets) this.emitFile({ type: 'asset', fileName, source })
    },
  }
}
