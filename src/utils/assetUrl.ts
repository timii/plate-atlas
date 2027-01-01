export function pickMirroredAssetUrl(localPath?: string | null): string {
  // keep image loading anchored to mirrored local assets
  if (!localPath) {
    return ''
  }

  const normalizedPath = localPath.replace(/^\/+/, '')
  const revision = __IMAGE_REVISIONS__[normalizedPath]
  return `${import.meta.env.BASE_URL}${normalizedPath}${revision ? '?v=' + revision : ''}`
}

// share one copy of the generated size table with the offline download dialog
export const photoSizes = __PHOTO_SIZES__

export function thumbnailUrl(path?: string | null) {
  if (!path || !photoSizes[path]?.[1]) return pickMirroredAssetUrl(path)
  // a new encoding can change the thumbnail without changing its source
  return `${import.meta.env.BASE_URL}${path}.thumb.webp?v=${__IMAGE_REVISIONS__[path]}&size=${photoSizes[path][1]}`
}
