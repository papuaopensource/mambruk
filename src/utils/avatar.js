export const AVATAR_MAX_BYTES = 1024 * 1024
export const AVATAR_PREFIX = '/avatars/'

/**
 * @param {Uint8Array} bytes
 * @returns {{ type: string, ext: string } | null}
 */
export function photoType(bytes) {
  const at = (/** @type {number[]} */ sig, offset = 0) =>
    sig.every((b, i) => bytes[offset + i] === b)
  if (at([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    return { type: 'image/png', ext: 'png' }
  if (at([0xff, 0xd8, 0xff])) return { type: 'image/jpeg', ext: 'jpg' }
  // RIFF....WEBP
  if (at([0x52, 0x49, 0x46, 0x46]) && at([0x57, 0x45, 0x42, 0x50], 8))
    return { type: 'image/webp', ext: 'webp' }
  return null
}

// avatarPath gives a new path per upload, so old paths stay cacheable.
/**
 * @param {string} handle
 * @param {string} id
 * @param {string} ext
 */
export function avatarPath(handle, id, ext) {
  return `${AVATAR_PREFIX}${handle}/${id}.${ext}`
}

// avatarKey turns a stored avatar_url into its R2 key.
/** @param {string | null | undefined} url */
export function avatarKey(url) {
  if (!url?.startsWith(AVATAR_PREFIX)) return null
  const key = url.slice(1)
  return /^avatars\/[a-z0-9-]+\/[a-z0-9-]+\.(png|jpg|webp)$/.test(key)
    ? key
    : null
}
