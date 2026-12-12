import { fetchRecipes } from '@api/recipes'
import type { RecipeIndex } from '@models/recipe'
import { render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { axe } from 'vitest-axe'
import { APP_LINKS } from '../../constants/appLinks'
import type { PostMeta } from '../Blog/posts'
import Home from './Home'

vi.mock('@api/recipes', () => ({
  fetchRecipes: vi.fn(),
}))

// Four posts, newest first (the order `posts` guarantees), so the Home blog
// section has more posts than it may show.
vi.mock('../Blog/posts', async (importOriginal) => {
  const original = await importOriginal<typeof import('../Blog/posts')>()
  const post = (slug: string, title: string, date: string): PostMeta => ({
    slug,
    title,
    date,
    description: `${title} description`,
    tags: [],
    readingTime: 5,
  })
  return {
    ...original,
    posts: [
      post('fourth-post', 'Fourth post', '2026-11-01'),
      post('third-post', 'Third post', '2026-10-01'),
      post('second-post', 'Second post', '2026-09-01'),
      post('first-post', 'First post', '2026-08-01'),
    ],
  }
})

const mockRecipes: RecipeIndex[] = [
  {
    id: 'rec-001',
    title: 'Classic Margherita Pizza',
    slug: 'classic-margherita-pizza',
    coverImage: { alt: 'Margherita pizza', processedAt: 1_700_000_000_000 },
    tags: ['Italian', 'Quick'],
    prepTime: 15,
    cookTime: 12,
    servings: 4,
    createdAt: '2026-03-20T10:00:00Z',
  },
]

const renderHome = () =>
  render(
    <MemoryRouter>
      <Home />
    </MemoryRouter>
  )

describe('Home', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(fetchRecipes).mockResolvedValue(mockRecipes)
  })

  it('renders a single h1 with the name', () => {
    renderHome()
    expect(
      screen.getByRole('heading', { level: 1, name: 'Akli Aissat' })
    ).toBeInTheDocument()
  })

  it('displays the role', () => {
    renderHome()
    expect(screen.getByText('Full-stack engineer')).toBeInTheDocument()
  })

  it('displays the bio copy matching the design', () => {
    renderHome()
    expect(
      screen.getByText(
        /I build beautiful, responsive web applications with React, TypeScript/i
      )
    ).toBeInTheDocument()
  })

  it('renders the profile image with real alt text', () => {
    renderHome()
    const img = screen.getByRole('img', { name: 'Portrait of Akli Aissat' })
    expect(img).toBeInTheDocument()
    expect(img).toHaveAttribute('src', expect.stringContaining('profile'))
  })

  it('renders a Download CV CTA', () => {
    renderHome()
    const link = screen.getByRole('link', { name: 'Download CV' })
    expect(link).toHaveAttribute('download')
  })

  it('renders the Apps & experiments link section as a list of rows linking to the new subdomain URLs', () => {
    renderHome()
    const heading = screen.getByRole('heading', {
      level: 2,
      name: /apps & experiments/i,
    })
    expect(heading).toBeInTheDocument()

    const pokedexHeading = screen.getByRole('heading', {
      level: 3,
      name: 'Pokedex',
    })
    expect(pokedexHeading.closest('a')).toHaveAttribute(
      'href',
      APP_LINKS.Pokedex
    )

    const storybookHeading = screen.getByRole('heading', {
      level: 3,
      name: 'Storybook',
    })
    expect(storybookHeading.closest('a')).toHaveAttribute(
      'href',
      APP_LINKS.Storybook
    )

    const paperPlaneHeading = screen.getByRole('heading', {
      level: 3,
      name: 'Paper Plane',
    })
    expect(paperPlaneHeading.closest('a')).toHaveAttribute(
      'href',
      APP_LINKS.PaperPlane
    )

    const section = heading.closest('section')!
    expect(
      within(section).getByRole('link', { name: 'All apps' })
    ).toHaveAttribute('href', '/apps')
  })

  it('shows only the 3 most recent apps', () => {
    renderHome()
    const section = screen
      .getByRole('heading', { level: 2, name: /apps & experiments/i })
      .closest('section')!
    const rowTitles = within(section)
      .getAllByRole('heading', { level: 3 })
      .map((heading) => heading.textContent)
    expect(rowTitles).toEqual(['Paper Plane', 'Storybook', 'Pokedex'])
  })

  it('shows only the 3 most recent blog posts', () => {
    renderHome()
    const section = screen
      .getByRole('heading', { level: 2, name: /the blog/i })
      .closest('section')!
    const rowTitles = within(section)
      .getAllByRole('heading', { level: 3 })
      .map((heading) => heading.textContent)
    expect(rowTitles).toEqual(['Fourth post', 'Third post', 'Second post'])
  })

  it('renders the blog link section with post rows', () => {
    renderHome()
    const heading = screen.getByRole('heading', { level: 2, name: /the blog/i })
    expect(heading).toBeInTheDocument()

    const section = heading.closest('section')!
    expect(
      within(section).getByRole('link', { name: 'All posts' })
    ).toHaveAttribute('href', '/blog')
  })

  it('renders the From the Kitchen recipe rail once recipes load', async () => {
    renderHome()
    await waitFor(() => {
      expect(screen.getByText('Classic Margherita Pizza')).toBeInTheDocument()
    })
    expect(
      screen.getByRole('heading', { name: /lately i.ve been cooking/i })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: /browse all recipes/i })
    ).toHaveAttribute('href', '/recipes')
  })

  it('shows the kitchen section with card skeletons and one status line, and no spinner, while loading', async () => {
    vi.mocked(fetchRecipes).mockReturnValue(new Promise(() => {}))
    const { container } = renderHome()

    const section = screen
      .getByRole('heading', { name: /lately i.ve been cooking/i })
      .closest('section')!
    // getByRole throws if a spinner's own status is also present.
    expect(within(section).getByRole('status')).toHaveTextContent(
      'Loading recipes…'
    )
    expect(
      within(section).getByRole('link', { name: /browse all recipes/i })
    ).toBeInTheDocument()
    expect(await axe(container)).toHaveNoViolations()
  })

  it('swaps the skeleton for the recipes once they load', async () => {
    renderHome()
    expect(screen.getByRole('status')).toHaveTextContent('Loading recipes…')

    await waitFor(() => {
      expect(screen.getByText('Classic Margherita Pizza')).toBeInTheDocument()
    })
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('removes the kitchen section when there are no recipes', async () => {
    vi.mocked(fetchRecipes).mockResolvedValue([])
    renderHome()
    expect(screen.getByText(/lately i.ve been cooking/i)).toBeInTheDocument()

    await waitFor(() => {
      expect(
        screen.queryByText(/lately i.ve been cooking/i)
      ).not.toBeInTheDocument()
    })
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('removes the kitchen section when the API fails', async () => {
    vi.mocked(fetchRecipes).mockRejectedValue(new Error('500'))
    renderHome()
    expect(screen.getByText(/lately i.ve been cooking/i)).toBeInTheDocument()

    await waitFor(() => {
      expect(
        screen.queryByText(/lately i.ve been cooking/i)
      ).not.toBeInTheDocument()
    })
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('renders content with no detectable axe violations', async () => {
    const { container } = renderHome()
    await waitFor(() => {
      expect(screen.getByText('Classic Margherita Pizza')).toBeInTheDocument()
    })

    expect(await axe(container)).toHaveNoViolations()
  })
})
