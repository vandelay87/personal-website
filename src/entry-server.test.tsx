// @vitest-environment node
import { fetchRecipes, fetchTags } from '@api/recipes'
import type { Recipe, RecipeIndex } from '@models/recipe'
import { getPost, HERO_IMAGE_SIZES } from '@pages/Blog/posts'
import { JSDOM } from 'jsdom'
import { describe, it, expect, vi } from 'vitest'
import { render } from './entry-server'

vi.mock('@api/recipes', () => ({
  fetchRecipes: vi.fn(),
  fetchTags: vi.fn(),
}))

const parseHtml = (html: string): Document => new JSDOM(html).window.document

const findHeadImagePreloads = (document: Document): HTMLLinkElement[] => [
  ...document.querySelectorAll<HTMLLinkElement>(
    'head link[rel="preload"][as="image"]'
  ),
]

describe('entry-server render', () => {
  describe('home page /', () => {
    it('returns non-empty HTML', async () => {
      const html = await render('/')
      expect(html).toBeTruthy()
      expect(html.length).toBeGreaterThan(0)
    })

    it('contains the correct <title> tag', async () => {
      const html = await render('/')
      expect(html).toContain('<title>Akli Aissat — Full-Stack Engineer</title>')
    })

    it('contains OG meta tags', async () => {
      const html = await render('/')
      expect(html).toContain('property="og:title"')
      expect(html).toContain('property="og:description"')
      expect(html).toContain('property="og:type"')
      expect(html).toContain('property="og:url"')
    })

    it('contains twitter meta tags', async () => {
      const html = await render('/')
      expect(html).toContain('name="twitter:card"')
      expect(html).toContain('name="twitter:title"')
      expect(html).toContain('name="twitter:description"')
    })

    it('contains the root div with content inside', async () => {
      const html = await render('/')
      expect(html).toContain('<div id="root">')
      // The root div should not be empty — it should have rendered content
      expect(html).not.toContain('<div id="root"></div>')
    })

    it("always renders ThemeToggle in its light-theme state, since SSR has no way to know the visitor's real theme", async () => {
      const html = await render('/')
      // The server always runs with no `document`, so ThemeToggle must always
      // start from its light-theme markup — the client's mount-gated
      // useLayoutEffect correction depends on the first client render
      // matching this exactly. If SSR output ever became theme-dependent,
      // this would drift from the client's first render and reintroduce a
      // hydration mismatch.
      expect(html).toContain('aria-label="Switch to dark mode"')
      expect(html).not.toContain('aria-label="Switch to light mode"')
    })
  })

  describe('apps page /apps', () => {
    it('returns non-empty HTML', async () => {
      const html = await render('/apps')
      expect(html).toBeTruthy()
      expect(html.length).toBeGreaterThan(0)
    })

    it('contains the correct <title> tag', async () => {
      const html = await render('/apps')
      expect(html).toContain(
        '<title>Apps &amp; Experiments | Akli Aissat</title>'
      )
    })

    it('contains OG meta tags', async () => {
      const html = await render('/apps')
      expect(html).toContain('property="og:title"')
      expect(html).toContain('property="og:description"')
    })

    it('contains the root div with content inside', async () => {
      const html = await render('/apps')
      expect(html).toContain('<div id="root">')
      expect(html).not.toContain('<div id="root"></div>')
    })
  })

  describe('blog index page /blog', () => {
    it('returns non-empty HTML', async () => {
      const html = await render('/blog')
      expect(html).toBeTruthy()
      expect(html.length).toBeGreaterThan(0)
    })

    it('contains the correct <title> tag', async () => {
      const html = await render('/blog')
      expect(html).toContain('<title>Blog | Akli Aissat</title>')
    })
  })

  describe('canonical link', () => {
    it('includes canonical link for /', async () => {
      const html = await render('/')
      expect(html).toContain('rel="canonical"')
      expect(html).toContain('href="https://akli.dev/"')
    })

    it('includes canonical link for /apps', async () => {
      const html = await render('/apps')
      expect(html).toContain('rel="canonical"')
      expect(html).toContain('href="https://akli.dev/apps"')
    })
  })

  describe('blog post /blog/building-a-pokedex', () => {
    it('renders full blog post content including resolved Suspense boundary', async () => {
      const html = await render('/blog/building-a-pokedex')
      // Real content from the blog post should be in the HTML
      expect(html).toContain('Pokedex')
    })

    it('contains blog-post-specific meta tags', async () => {
      const html = await render('/blog/building-a-pokedex')
      expect(html).toContain(
        '<title>Building a Pokedex with React and AWS | Akli Aissat</title>'
      )
      expect(html).toContain('property="og:title"')
      expect(html).toContain('Building a Pokedex with React and AWS')
      expect(html).toContain('property="og:type" content="article"')
      expect(html).toContain('href="https://akli.dev/blog/building-a-pokedex"')
    })

    it('contains OG image for blog post with image', async () => {
      const html = await render('/blog/building-a-pokedex')
      expect(html).toContain('property="og:image"')
      expect(html).toContain(
        'https://images.akli.dev/blog/building-a-pokedex/pokedex-desktop-full.webp'
      )
    })

    it('contains twitter large image card for blog post with image', async () => {
      const html = await render('/blog/building-a-pokedex')
      expect(html).toContain(
        'name="twitter:card" content="summary_large_image"'
      )
      expect(html).toContain('name="twitter:image"')
    })

    describe('hero image preload', () => {
      it('emits exactly one high-priority image preload in <head> requesting exactly what the rendered hero <img> requests', async () => {
        // React 19's server renderer also emits its own matching image preload
        // at the start of #root, in <body> — expected, and not counted here.
        const document = parseHtml(await render('/blog/building-a-pokedex'))
        const preloads = findHeadImagePreloads(document)
        const hero = getPost('building-a-pokedex')?.hero?.image
        const heroImg = [...document.querySelectorAll('body img')].find(
          (img) => img.getAttribute('alt') === hero?.alt
        )

        expect(heroImg?.getAttribute('src')).toBe(hero?.src)
        expect(heroImg?.getAttribute('srcset')).toBe(hero?.srcSet)
        expect(heroImg?.getAttribute('sizes')).toBe(HERO_IMAGE_SIZES)
        expect(preloads).toHaveLength(1)
        const [preload] = preloads
        expect(preload.getAttribute('fetchpriority')).toBe('high')
        expect(preload.getAttribute('href')).toBe(heroImg?.getAttribute('src'))
        expect(preload.getAttribute('imagesrcset')).toBe(
          heroImg?.getAttribute('srcset')
        )
        expect(preload.getAttribute('imagesizes')).toBe(
          heroImg?.getAttribute('sizes')
        )
      })

      it.each(['/', '/blog', '/apps'])(
        'does not emit an image preload in <head> for the non-post route %s',
        async (route) => {
          expect(
            findHeadImagePreloads(parseHtml(await render(route)))
          ).toHaveLength(0)
        }
      )
    })
  })

  describe('recipes list page /recipes', () => {
    const mockRecipeIndex: RecipeIndex[] = [
      {
        id: 'r1',
        title: 'Spaghetti Bolognese',
        slug: 'spaghetti-bolognese',
        coverImage: { alt: 'A bowl of spaghetti bolognese' },
        tags: ['Italian', 'Pasta'],
        prepTime: 15,
        cookTime: 45,
        servings: 4,
        createdAt: '2026-03-01T12:00:00Z',
      },
    ]

    // /recipes suspends on the server (Suspense + `use()`) rather than
    // fetching in an effect (which never runs during SSR) — these confirm
    // the streaming render (onAllReady) actually waits for it to resolve
    // instead of shipping the loading fallback or hanging.
    it('waits for the fetch and renders the loaded recipe title', async () => {
      vi.mocked(fetchRecipes).mockResolvedValue(mockRecipeIndex)
      vi.mocked(fetchTags).mockResolvedValue([{ tag: 'Italian', count: 1 }])

      const html = await render('/recipes')

      expect(html).toContain('Spaghetti Bolognese')
    })

    it('renders the coming-soon copy when there are no recipes yet', async () => {
      vi.mocked(fetchRecipes).mockResolvedValue([])
      vi.mocked(fetchTags).mockResolvedValue([])

      const html = await render('/recipes')

      expect(html).toContain('Recipes coming soon')
    })

    it('degrades gracefully to client-side retry instead of hanging or crashing the page when the fetch rejects', async () => {
      // React defers a Suspense boundary that errors during server rendering
      // to client-side hydration rather than emitting the ErrorBoundary's
      // fallback in the static HTML — the page around it (header/footer)
      // still renders, and the boundary ships its loading fallback plus a
      // recovery marker for the client to retry and show the real error UI.
      vi.spyOn(console, 'error').mockImplementation(() => {})
      vi.mocked(fetchRecipes).mockRejectedValue(
        new Error('500 Internal Server Error')
      )
      vi.mocked(fetchTags).mockRejectedValue(
        new Error('500 Internal Server Error')
      )

      const html = await render('/recipes')

      expect(html).toContain('<title>Recipes | Akli Aissat</title>')
      expect(html).toContain('Switched to client rendering')
    })
  })

  describe('recipe detail page /recipes/:slug with prefetched data', () => {
    const mockRecipe: Recipe = {
      id: 'r1',
      title: 'Spaghetti Bolognese',
      slug: 'spaghetti-bolognese',
      coverImage: { alt: 'A bowl of spaghetti bolognese' },
      tags: ['Italian', 'Pasta'],
      prepTime: 15,
      cookTime: 45,
      servings: 4,
      createdAt: '2026-03-01T12:00:00Z',
      intro: 'A classic Italian pasta dish with rich meat sauce.',
      ingredients: [
        { item: 'spaghetti', quantity: '400', unit: 'g' },
        { item: 'minced beef', quantity: '500', unit: 'g' },
      ],
      steps: [
        {
          stepId: '9d904a59-e83f-43b8-9f40-fbdb3008974c',
          order: 1,
          text: 'Boil the pasta.',
        },
        {
          stepId: '1b2c3d4e-5f60-4a1b-8c2d-3e4f5a6b7c8d',
          order: 2,
          text: 'Brown the mince.',
        },
      ],
      authorId: 'a1',
      authorName: 'Akli Aissat',
      updatedAt: '2026-03-02T10:00:00Z',
      status: 'published',
    }

    it('produces HTML containing the recipe title', async () => {
      const html = await render('/recipes/spaghetti-bolognese', {
        recipe: mockRecipe,
      })
      expect(html).toContain('Spaghetti Bolognese')
    })

    it('produces HTML containing Open Graph meta tags for the recipe', async () => {
      const html = await render('/recipes/spaghetti-bolognese', {
        recipe: mockRecipe,
      })
      expect(html).toContain('property="og:title" content="Spaghetti Bolognese')
      expect(html).toContain('property="og:description"')
      expect(html).toContain('property="og:image"')
      expect(html).toContain('property="og:type" content="article"')
    })

    it('produces HTML containing Twitter card meta tags for the recipe', async () => {
      const html = await render('/recipes/spaghetti-bolognese', {
        recipe: mockRecipe,
      })
      expect(html).toContain(
        'name="twitter:card" content="summary_large_image"'
      )
      expect(html).toContain('name="twitter:title"')
      expect(html).toContain('name="twitter:image"')
    })

    it('still renders without prefetched data (loading/fallback state)', async () => {
      const html = await render('/recipes/spaghetti-bolognese')
      expect(html).toBeTruthy()
      expect(html).toContain('<div id="root">')
      expect(html).not.toContain('<div id="root"></div>')
    })

    it('injects the recipe data script before the root div so the client can read it back before hydration', async () => {
      const html = await render('/recipes/spaghetti-bolognese', {
        recipe: mockRecipe,
      })

      expect(html).toContain('window.__RECIPE_DATA__=')
      expect(html.indexOf('window.__RECIPE_DATA__=')).toBeLessThan(
        html.indexOf('<div id="root">')
      )
    })

    it('does not inject a recipe data script when no data was prefetched', async () => {
      const html = await render('/recipes/spaghetti-bolognese')

      expect(html).not.toContain('__RECIPE_DATA__')
    })
  })

  describe('error handling', () => {
    it('rejects or signals an error when the render crashes', async () => {
      vi.resetModules()

      const CrashingComponent = () => {
        throw new Error('Simulated render crash')
      }

      vi.doMock('./routes', () => ({
        routes: [{ path: '*', element: <CrashingComponent /> }],
      }))

      try {
        const { render: renderWithError } = await import('./entry-server')

        await expect(renderWithError('/')).rejects.toThrow('Simulated render crash')
      } finally {
        vi.doUnmock('./routes')
        vi.resetModules()
      }
    })
  })
})
