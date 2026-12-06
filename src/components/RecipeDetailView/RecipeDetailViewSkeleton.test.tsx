import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'

import RecipeDetailViewSkeleton from './RecipeDetailViewSkeleton'

describe('RecipeDetailViewSkeleton', () => {
  it('keeps the back link and hides every placeholder from assistive tech', async () => {
    const { container } = render(
      <MemoryRouter>
        <RecipeDetailViewSkeleton />
      </MemoryRouter>
    )

    expect(screen.getByRole('link', { name: /all recipes/i })).toBeInTheDocument()
    // Only the link is exposed: no empty headings or lists.
    expect(screen.queryByRole('heading')).not.toBeInTheDocument()
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
    expect(await axe(container)).toHaveNoViolations()
  })
})
