import { render, screen, fireEvent, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { axe } from 'vitest-axe'
import Blog from './Blog'

const mockPosts = vi.hoisted(() => ({
  value: [
    {
      title: 'Building a Pokedex with React and AWS',
      date: '2026-04-06',
      description:
        'How I built a searchable Pokemon encyclopedia with React 19, AWS CDK, DynamoDB, and Lambda.',
      tags: ['react', 'aws', 'cdk'],
      slug: 'building-a-pokedex',
      readingTime: 8,
    },
    {
      title: 'CDK Custom Resources Deep Dive',
      date: '2026-03-15',
      description: 'A deep dive into AWS CDK custom resources and providers.',
      tags: ['aws', 'cdk'],
      slug: 'cdk-custom-resources',
      readingTime: 12,
    },
    {
      title: 'React Testing Patterns',
      date: '2026-02-01',
      description: 'Practical patterns for testing React components.',
      tags: ['react', 'testing'],
      slug: 'react-testing-patterns',
      readingTime: 5,
    },
  ],
}))

vi.mock('./posts', () => ({
  get posts() {
    return mockPosts.value
  },
  formatDate: (dateString: string): string => {
    const date = new Date(dateString + 'T00:00:00')
    return date.toLocaleDateString('en-GB', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  },
}))

const renderBlog = (initialRoute = '/blog') => {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <Blog />
    </MemoryRouter>
  )
}

const getFilterBar = () =>
  screen.getByRole('group', { name: /filter posts by tag/i })

// The active tag name renders in its own <span>, splitting text like
// "2 posts tagged aws" across sibling text nodes — a plain string/regex
// matcher only matches a single node, so this checks an element's full
// textContent instead.
const getByExactText = (text: string) =>
  screen.getByText((_, element) => element?.textContent === text)

describe('Blog', () => {
  beforeEach(() => {
    mockPosts.value = [
      {
        title: 'Building a Pokedex with React and AWS',
        date: '2026-04-06',
        description:
          'How I built a searchable Pokemon encyclopedia with React 19, AWS CDK, DynamoDB, and Lambda.',
        tags: ['react', 'aws', 'cdk'],
        slug: 'building-a-pokedex',
        readingTime: 8,
      },
      {
        title: 'CDK Custom Resources Deep Dive',
        date: '2026-03-15',
        description: 'A deep dive into AWS CDK custom resources and providers.',
        tags: ['aws', 'cdk'],
        slug: 'cdk-custom-resources',
        readingTime: 12,
      },
      {
        title: 'React Testing Patterns',
        date: '2026-02-01',
        description: 'Practical patterns for testing React components.',
        tags: ['react', 'testing'],
        slug: 'react-testing-patterns',
        readingTime: 5,
      },
    ]
  })

  it('renders the page heading', () => {
    renderBlog()
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Notes I keep meaning to write more of.',
      })
    ).toBeInTheDocument()
  })

  describe('post rendering', () => {
    it('renders each post as an article', () => {
      renderBlog()
      expect(screen.getAllByRole('article')).toHaveLength(3)
    })

    it('renders all posts sorted by date (newest first)', () => {
      renderBlog()
      const links = screen.getAllByRole('link')
      const postLinks = links.filter((link) =>
        link.getAttribute('href')?.startsWith('/blog/')
      )
      expect(postLinks).toHaveLength(3)
      expect(postLinks[0]).toHaveTextContent(
        'Building a Pokedex with React and AWS'
      )
      expect(postLinks[1]).toHaveTextContent('CDK Custom Resources Deep Dive')
      expect(postLinks[2]).toHaveTextContent('React Testing Patterns')
    })

    it('renders the title as a link to the post', () => {
      renderBlog()
      const heading = screen.getByRole('heading', {
        level: 2,
        name: 'Building a Pokedex with React and AWS',
      })
      expect(heading.closest('a')).toHaveAttribute(
        'href',
        '/blog/building-a-pokedex'
      )
    })

    it('renders the date for each post', () => {
      renderBlog()
      expect(screen.getByText(/6\s+April\s+2026/)).toBeInTheDocument()
      expect(screen.getByText(/15\s+March\s+2026/)).toBeInTheDocument()
      expect(screen.getByText(/1\s+February\s+2026/)).toBeInTheDocument()
    })

    it('renders the reading time for each post', () => {
      renderBlog()
      expect(screen.getByText(/8 min read/)).toBeInTheDocument()
      expect(screen.getByText(/12 min read/)).toBeInTheDocument()
      expect(screen.getByText(/5 min read/)).toBeInTheDocument()
    })

    it('renders the description for each post', () => {
      renderBlog()
      expect(
        screen.getByText(
          'How I built a searchable Pokemon encyclopedia with React 19, AWS CDK, DynamoDB, and Lambda.'
        )
      ).toBeInTheDocument()
      expect(
        screen.getByText(
          'A deep dive into AWS CDK custom resources and providers.'
        )
      ).toBeInTheDocument()
      expect(
        screen.getByText('Practical patterns for testing React components.')
      ).toBeInTheDocument()
    })

    it('renders a tag chip list within each post', () => {
      renderBlog()
      // 2 posts have "aws"; each post's tag chips live in their own <ul>
      expect(screen.getAllByRole('button', { name: 'aws' })).toHaveLength(3) // 1 in the top filter bar + 2 within post cards
    })
  })

  describe('tag filter bar', () => {
    it('renders a group of tag filter chips including "All"', () => {
      renderBlog()
      const bar = getFilterBar()
      expect(
        within(bar).getByRole('button', { name: 'All' })
      ).toBeInTheDocument()
      expect(
        within(bar).getByRole('button', { name: 'react' })
      ).toBeInTheDocument()
      expect(
        within(bar).getByRole('button', { name: 'aws' })
      ).toBeInTheDocument()
      expect(
        within(bar).getByRole('button', { name: 'cdk' })
      ).toBeInTheDocument()
      expect(
        within(bar).getByRole('button', { name: 'testing' })
      ).toBeInTheDocument()
    })

    it('"All" is pressed by default', () => {
      renderBlog()
      const bar = getFilterBar()
      expect(within(bar).getByRole('button', { name: 'All' })).toHaveAttribute(
        'aria-pressed',
        'true'
      )
    })
  })

  describe('tag filtering', () => {
    it('filters posts when a tag is clicked', () => {
      renderBlog()

      const bar = getFilterBar()
      fireEvent.click(within(bar).getByRole('button', { name: 'testing' }))

      expect(screen.getByText('React Testing Patterns')).toBeInTheDocument()
      expect(
        screen.queryByText('Building a Pokedex with React and AWS')
      ).not.toBeInTheDocument()
      expect(
        screen.queryByText('CDK Custom Resources Deep Dive')
      ).not.toBeInTheDocument()
    })

    it('highlights the active tag with aria-pressed', () => {
      renderBlog()

      const bar = getFilterBar()
      fireEvent.click(within(bar).getByRole('button', { name: 'aws' }))

      const pressedButtons = screen.getAllByRole('button', { name: 'aws' })
      pressedButtons.forEach((button) => {
        expect(button).toHaveAttribute('aria-pressed', 'true')
      })
    })

    it('deselects tag when clicking the active tag again', () => {
      renderBlog()

      const bar = getFilterBar()
      fireEvent.click(within(bar).getByRole('button', { name: 'testing' }))
      expect(
        screen.queryByText('Building a Pokedex with React and AWS')
      ).not.toBeInTheDocument()

      fireEvent.click(within(bar).getByRole('button', { name: 'testing' }))

      expect(
        screen.getByText('Building a Pokedex with React and AWS')
      ).toBeInTheDocument()
      expect(
        screen.getByText('CDK Custom Resources Deep Dive')
      ).toBeInTheDocument()
      expect(screen.getByText('React Testing Patterns')).toBeInTheDocument()
    })

    it('clicking "All" clears an active filter', () => {
      renderBlog('/blog?tag=testing')
      const bar = getFilterBar()
      fireEvent.click(within(bar).getByRole('button', { name: 'All' }))

      expect(
        screen.getByText('Building a Pokedex with React and AWS')
      ).toBeInTheDocument()
      expect(screen.getByText('React Testing Patterns')).toBeInTheDocument()
    })

    it('shows only posts matching the clicked tag', () => {
      renderBlog()

      const bar = getFilterBar()
      fireEvent.click(within(bar).getByRole('button', { name: 'aws' }))

      expect(
        screen.getByText('Building a Pokedex with React and AWS')
      ).toBeInTheDocument()
      expect(
        screen.getByText('CDK Custom Resources Deep Dive')
      ).toBeInTheDocument()
      expect(
        screen.queryByText('React Testing Patterns')
      ).not.toBeInTheDocument()
    })

    it('pre-filters posts when loaded with ?tag= in the URL', () => {
      renderBlog('/blog?tag=testing')

      expect(screen.getByText('React Testing Patterns')).toBeInTheDocument()
      expect(
        screen.queryByText('Building a Pokedex with React and AWS')
      ).not.toBeInTheDocument()
      expect(
        screen.queryByText('CDK Custom Resources Deep Dive')
      ).not.toBeInTheDocument()
    })

    it('highlights the pre-filtered tag from URL', () => {
      renderBlog('/blog?tag=aws')

      const awsButtons = screen.getAllByRole('button', { name: 'aws' })
      awsButtons.forEach((button) => {
        expect(button).toHaveAttribute('aria-pressed', 'true')
      })
    })

    it('provides a visible "clear" affordance when a tag is active', () => {
      renderBlog('/blog?tag=aws')
      expect(
        screen.getByRole('button', { name: '✕ clear' })
      ).toBeInTheDocument()
    })

    it('does not show the "clear" affordance when no tag is active', () => {
      renderBlog()
      expect(
        screen.queryByRole('button', { name: '✕ clear' })
      ).not.toBeInTheDocument()
    })
  })

  describe('result count announcement', () => {
    it('announces the total pluralized count with no filter', () => {
      renderBlog()
      expect(screen.getByText('3 posts')).toBeInTheDocument()
    })

    it('announces the pluralized filtered count and active tag', () => {
      renderBlog('/blog?tag=testing')
      expect(getByExactText('1 post tagged testing')).toBeInTheDocument()
    })

    it('updates the announced count when the filter changes', () => {
      renderBlog()
      const bar = getFilterBar()
      fireEvent.click(within(bar).getByRole('button', { name: 'aws' }))
      expect(getByExactText('2 posts tagged aws')).toBeInTheDocument()
    })
  })

  describe('empty states', () => {
    it('shows "No posts tagged" with a "Show all posts" link when tag matches nothing', () => {
      renderBlog('/blog?tag=nonexistent')

      expect(
        getByExactText('No posts tagged nonexistent yet.')
      ).toBeInTheDocument()

      const showAllLink = screen.getByRole('button', {
        name: /show all posts/i,
      })
      expect(showAllLink).toBeInTheDocument()
    })

    it('shows "Posts coming soon" when no posts exist', () => {
      mockPosts.value = []
      renderBlog()

      expect(screen.getByText(/posts coming soon/i)).toBeInTheDocument()
    })

    it('does not show tag filter buttons when no posts exist', () => {
      mockPosts.value = []
      renderBlog()

      expect(
        screen.queryByRole('button', { name: 'react' })
      ).not.toBeInTheDocument()
      expect(
        screen.queryByRole('button', { name: 'aws' })
      ).not.toBeInTheDocument()
    })
  })

  describe('accessibility', () => {
    it('renders the default post list with no detectable axe violations', async () => {
      const { container } = renderBlog()
      expect(await axe(container)).toHaveNoViolations()
    })

    it('renders the empty state with no detectable axe violations', async () => {
      mockPosts.value = []
      const { container } = renderBlog()
      expect(await axe(container)).toHaveNoViolations()
    })
  })
})
