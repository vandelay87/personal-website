// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { blogImageSources } from '@models/image'
import { describe, expect, it } from 'vitest'

const POSTS_DIR = dirname(fileURLToPath(import.meta.url))

const HERO_STEM = /^hero:\n {2}stem: *"?([\w-]+)"?$/m
const POST_IMAGE_STEM = /<PostImage\b[^>]*?\bstem="([\w-]+)"/g

const postImages = readdirSync(POSTS_DIR)
  .filter((file) => file.endsWith('.mdx'))
  .flatMap((file) => {
    const slug = file.slice(0, -'.mdx'.length)
    const source = readFileSync(join(POSTS_DIR, file), 'utf8')
    const heroStem = source.match(HERO_STEM)?.[1]
    const inlineStems = [...source.matchAll(POST_IMAGE_STEM)].map(
      ([, stem]) => stem
    )
    return [...(heroStem ? [heroStem] : []), ...inlineStems].map(
      (stem) => [`${slug}/${stem}`, slug, stem] as const
    )
  })

describe('post images', () => {
  it('finds the hero and inline images in the posts', () => {
    expect(postImages.map(([key]) => key)).toEqual(
      expect.arrayContaining([
        'paper-plane/paper-plane-fly',
        'paper-plane/paper-plane-hangar',
        'paper-plane/paper-plane-leaderboard',
      ])
    )
  })

  // A missing entry means the image collapses to 0px while it loads and
  // the post jumps when it arrives (#511). Run `pnpm resize:blog-images`.
  it.each(postImages)(
    '%s has a recorded size, so its space is reserved while it loads',
    (_key, slug, stem) => {
      expect(blogImageSources(slug, stem).aspectRatio).toMatch(/^\d+\/\d+$/)
    }
  )
})
