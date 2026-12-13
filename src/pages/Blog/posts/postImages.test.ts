// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { blogImageKey, blogImageSources } from '@models/image'
import { describe, expect, it } from 'vitest'
import { posts } from './index'

// A post image with no recorded size collapses to 0px while it loads, and the
// post jumps when it arrives (#511). Run `pnpm resize:blog-images` to record it.

const POSTS_DIR = dirname(fileURLToPath(import.meta.url))

const POST_IMAGE_TAG = /<PostImage\b[^>]*>/g
// stem="x", stem='x', stem={'x'}, stem={"x"} or stem={`x`}
const STEM_PROP = /\bstem=\{?\s*(["'`])([^"'`]+)\1\s*\}?/

const inlineImages = readdirSync(POSTS_DIR)
  .filter((file) => file.endsWith('.mdx'))
  .flatMap((file) => {
    const slug = file.slice(0, -'.mdx'.length)
    const source = readFileSync(join(POSTS_DIR, file), 'utf8')
    return [...source.matchAll(POST_IMAGE_TAG)].map(([tag]) => ({
      slug,
      tag,
      stem: tag.match(STEM_PROP)?.[2],
    }))
  })

describe('inline post images', () => {
  it('finds the PostImage tags in the posts', () => {
    expect(
      inlineImages.map(({ slug, stem }) => blogImageKey(slug, stem ?? '?'))
    ).toEqual(
      expect.arrayContaining([
        'paper-plane/paper-plane-hangar',
        'paper-plane/paper-plane-leaderboard',
      ])
    )
  })

  it.each(inlineImages)('$slug: $tag has a literal stem', ({ stem }) => {
    expect(stem).toBeDefined()
  })

  it.each(inlineImages)(
    '$slug/$stem has a recorded size, so its space is reserved while it loads',
    ({ slug, stem }) => {
      expect(blogImageSources(slug, stem ?? '').aspectRatio).toMatch(
        /^\d+\/\d+$/
      )
    }
  )
})

describe('hero images', () => {
  const heroes = posts.flatMap(({ slug, hero }) =>
    hero ? [{ slug, image: hero.image }] : []
  )

  it('finds the heroes in the post registry', () => {
    expect(heroes.map(({ slug }) => slug)).toContain('paper-plane')
  })

  it.each(heroes)(
    '$slug hero has a recorded size, so its space is reserved while it loads',
    ({ image }) => {
      expect(image.aspectRatio).toMatch(/^\d+\/\d+$/)
    }
  )
})
