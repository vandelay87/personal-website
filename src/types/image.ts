import blogImageDimensions from './blogImageDimensions.json' with { type: 'json' }

export const IMAGE_BASE = 'https://images.akli.dev'

export type ImageVariant = 'thumb' | 'medium' | 'full'

export interface ImageDimensions {
  width: number
  height: number
}

export const IMAGE_VARIANT_WIDTHS: Record<ImageVariant, number> = {
  thumb: 400,
  medium: 800,
  full: 1200,
}

export const blogImageUrl = (
  slug: string,
  stem: string,
  variant: ImageVariant
): string => `${IMAGE_BASE}/blog/${slug}/${stem}-${variant}.webp`

export const imageSrcSet = (
  urlFor: (variant: ImageVariant) => string,
  variants: readonly ImageVariant[]
): string =>
  variants
    .map((variant) => `${urlFor(variant)} ${IMAGE_VARIANT_WIDTHS[variant]}w`)
    .join(', ')

// Keys `blogImageDimensions.json`, which `pnpm resize:blog-images` writes.
export const blogImageKey = (slug: string, stem: string): string =>
  `${slug}/${stem}`

const BLOG_IMAGE_DIMENSIONS: Partial<Record<string, ImageDimensions>> =
  blogImageDimensions

export interface BlogImageSources {
  src: string
  srcSet: string
  aspectRatio?: string
}

export const blogImageSources = (
  slug: string,
  stem: string,
  variants: readonly ImageVariant[] = ['medium', 'full']
): BlogImageSources => {
  const urlFor = (variant: ImageVariant) => blogImageUrl(slug, stem, variant)
  const dimensions = BLOG_IMAGE_DIMENSIONS[blogImageKey(slug, stem)]
  return {
    src: urlFor(variants[0]),
    srcSet: imageSrcSet(urlFor, variants),
    ...(dimensions && {
      aspectRatio: `${dimensions.width}/${dimensions.height}`,
    }),
  }
}
