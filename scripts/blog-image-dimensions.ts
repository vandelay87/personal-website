import { join } from 'node:path'
import { globSync } from 'glob'
import sharp from 'sharp'
import { blogImageKey, type ImageDimensions } from '../src/types/image.ts'

const FULL_SUFFIX = '-full.webp'

/**
 * Reads the intrinsic size of every blog image's `-full` variant under
 * `blogDir` (`<post-slug>/<stem>-full.webp`), keyed `<post-slug>/<stem>`.
 * Every variant is a proportional resize of one source, so the full variant's
 * size gives the aspect ratio for all of them.
 */
export const readBlogImageDimensions = async (
  blogDir: string
): Promise<Record<string, ImageDimensions>> => {
  const paths = globSync(`*/*${FULL_SUFFIX}`, {
    cwd: blogDir,
    posix: true,
  }).sort()

  const entries = await Promise.all(
    paths.map(async (path) => {
      const [slug, file] = path.split('/')
      const { width, height } = await sharp(join(blogDir, path)).metadata()
      return [
        blogImageKey(slug, file.slice(0, -FULL_SUFFIX.length)),
        { width, height },
      ] as const
    })
  )

  return Object.fromEntries(entries)
}
