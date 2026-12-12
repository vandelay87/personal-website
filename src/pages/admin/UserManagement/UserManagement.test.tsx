import { fetchUsers, inviteUser, removeUser, UserExistsError } from '@api/users'
import { useAuth } from '@contexts/AuthContext'
import { ToastProvider } from '@contexts/ToastContext'
import type { AdminUser } from '@models/auth'
import {
  act,
  fireEvent,
  render,
  screen,
  within,
  type RenderResult,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'

import UserManagement from './UserManagement'

vi.mock('@api/users', () => ({
  fetchUsers: vi.fn(),
  inviteUser: vi.fn(),
  removeUser: vi.fn(),
  UserExistsError: class UserExistsError extends Error {
    constructor(message = 'User already exists') {
      super(message)
      this.name = 'UserExistsError'
    }
  },
}))

vi.mock('@contexts/AuthContext', () => ({
  useAuth: vi.fn(),
}))

const adminUser: AdminUser = {
  email: 'admin@akli.dev',
  userId: 'user-admin',
  role: 'admin',
  status: 'confirmed',
}

const contributorUser: AdminUser = {
  email: 'contrib@akli.dev',
  userId: 'user-contrib',
  role: 'contributor',
  status: 'confirmed',
}

const pendingUser: AdminUser = {
  email: 'pending@akli.dev',
  userId: 'user-pending',
  role: 'contributor',
  status: 'pending',
}

// UserManagement suspends on mount (Suspense + `use()`), so the initial
// render must be awaited inside an async act() — otherwise React defers the
// resolved commit indefinitely instead of applying it once the fetch
// settles.
const renderUserManagement = async (): Promise<RenderResult> => {
  let result!: RenderResult
  await act(async () => {
    result = render(
      <MemoryRouter initialEntries={['/admin/users']}>
        <ToastProvider>
          <UserManagement />
        </ToastProvider>
      </MemoryRouter>
    )
  })
  return result
}

describe('Admin UserManagement page', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(useAuth).mockReturnValue({
      getAccessToken: vi.fn().mockResolvedValue('token-123'),
      isAdmin: true,
      user: { email: 'admin@akli.dev', groups: ['admin'] },
      isAuthenticated: true,
      loading: false,
      login: vi.fn(),
      logout: vi.fn(),
    })
    vi.mocked(fetchUsers).mockResolvedValue([
      adminUser,
      contributorUser,
      pendingUser,
    ])
    vi.mocked(inviteUser).mockResolvedValue(undefined)
    vi.mocked(removeUser).mockResolvedValue(undefined)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  describe('user table (AC2)', () => {
    it('renders a row for each user with email, role badge, and status', async () => {
      await renderUserManagement()

      expect(screen.getByText('admin@akli.dev')).toBeInTheDocument()
      expect(screen.getByText('contrib@akli.dev')).toBeInTheDocument()
      expect(screen.getByText('pending@akli.dev')).toBeInTheDocument()

      // Role badges (at least one admin, two contributor)
      expect(screen.getAllByText(/admin/i).length).toBeGreaterThanOrEqual(1)
      expect(screen.getAllByText(/contributor/i).length).toBeGreaterThanOrEqual(
        2
      )

      // Status values
      expect(screen.getAllByText('Confirmed').length).toBeGreaterThanOrEqual(2)
      expect(screen.getByText('Pending')).toBeInTheDocument()
    })

    it('calls fetchUsers with the current access token on mount', async () => {
      await renderUserManagement()

      expect(fetchUsers).toHaveBeenCalledWith('token-123')
    })
  })

  describe('loading and error states (AC9)', () => {
    it('shows the page header and a skeleton list with one status line while fetching users', async () => {
      vi.mocked(fetchUsers).mockReturnValue(new Promise(() => {}))
      const { container } = await renderUserManagement()

      // getByRole throws if a spinner's own status sat alongside this one.
      expect(screen.getByRole('status')).toHaveTextContent('Loading users…')
      expect(
        screen.getByRole('heading', { level: 1, name: 'Users' })
      ).toBeInTheDocument()
      expect(await axe(container)).toHaveNoViolations()
    })

    it('shows an error state with a retry button when fetchUsers rejects', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => {})
      vi.mocked(fetchUsers).mockRejectedValueOnce(
        new Error('500 Internal Server Error')
      )
      await renderUserManagement()

      expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument()
    })

    it('re-fetches users when retry is clicked', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => {})
      vi.mocked(fetchUsers).mockRejectedValueOnce(
        new Error('500 Internal Server Error')
      )
      await renderUserManagement()

      const retryButton = screen.getByRole('button', { name: /retry/i })

      vi.mocked(fetchUsers).mockResolvedValueOnce([adminUser])
      // Retrying remounts and refetches (suspends again), so this click
      // must be awaited inside act().
      await act(async () => {
        fireEvent.click(retryButton)
      })

      expect(screen.getByText('admin@akli.dev')).toBeInTheDocument()
    })
  })

  describe('invite flow (AC3, AC4, AC5, AC6)', () => {
    it('opens an invite form with email input and role toggle when the Invite button is clicked', async () => {
      const user = userEvent.setup()
      await renderUserManagement()

      await user.click(screen.getByRole('button', { name: /invite user/i }))

      expect(screen.getByLabelText(/email/i)).toBeInTheDocument()
      expect(screen.getByRole('group', { name: /role/i })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Admin' })).toBeInTheDocument()
      expect(
        screen.getByRole('button', { name: 'Contributor' })
      ).toBeInTheDocument()
      expect(
        screen.getByRole('button', { name: /send invite/i })
      ).toBeInTheDocument()
    })

    it('disables the submit button while the email is invalid', async () => {
      const user = userEvent.setup()
      await renderUserManagement()

      await user.click(screen.getByRole('button', { name: /invite user/i }))

      const submitButton = screen.getByRole('button', { name: /send invite/i })
      expect(submitButton).toBeDisabled()

      const emailInput = screen.getByLabelText(/email/i)
      await user.type(emailInput, 'not-an-email')
      expect(submitButton).toBeDisabled()

      await user.clear(emailInput)
      await user.type(emailInput, 'new@akli.dev')
      expect(submitButton).toBeEnabled()
    })

    it('submits the invite and shows a success toast with the invited email', async () => {
      const user = userEvent.setup()
      await renderUserManagement()

      await user.click(screen.getByRole('button', { name: /invite user/i }))

      await user.type(screen.getByLabelText(/email/i), 'new@akli.dev')

      const adminRoleButton = screen.getByRole('button', { name: 'Admin' })
      const contributorRoleButton = screen.getByRole('button', {
        name: 'Contributor',
      })
      expect(contributorRoleButton).toHaveAttribute('aria-pressed', 'true')

      await user.click(adminRoleButton)
      expect(adminRoleButton).toHaveAttribute('aria-pressed', 'true')
      expect(contributorRoleButton).toHaveAttribute('aria-pressed', 'false')

      // Submitting a successful invite triggers a refresh, which remounts
      // and refetches (suspends again).
      await act(async () => {
        await user.click(screen.getByRole('button', { name: /send invite/i }))
      })

      expect(inviteUser).toHaveBeenCalledWith(
        'token-123',
        'new@akli.dev',
        'admin'
      )

      const toast = await screen.findByRole('button', {
        name: /invite sent to new@akli\.dev/i,
      })
      expect(toast).toBeInTheDocument()
    })

    it('shows an inline "User already exists" error when inviteUser rejects with UserExistsError', async () => {
      vi.mocked(inviteUser).mockRejectedValueOnce(new UserExistsError())

      const user = userEvent.setup()
      await renderUserManagement()

      await user.click(screen.getByRole('button', { name: /invite user/i }))
      const emailInput = screen.getByLabelText(/email/i)
      await user.type(emailInput, 'contrib@akli.dev')
      await user.click(screen.getByRole('button', { name: /send invite/i }))

      const alert = await screen.findByRole('alert')
      expect(alert).toHaveTextContent(/user already exists/i)
      // No success toast
      expect(screen.queryByText(/invite sent to/i)).not.toBeInTheDocument()

      // Email errors wire up aria-invalid + aria-describedby (AC: role="alert" + aria-invalid/aria-describedby)
      expect(emailInput).toHaveAttribute('aria-invalid', 'true')
      expect(emailInput).toHaveAttribute('aria-describedby', alert.id)
    })
  })

  describe('remove flow (AC7, AC8)', () => {
    it('does not render a remove button for the current user', async () => {
      await renderUserManagement()

      const adminRow = screen.getByText('admin@akli.dev').closest('li')
      expect(adminRow).not.toBeNull()

      const removeButton = within(adminRow as HTMLElement).queryByRole(
        'button',
        {
          name: /remove/i,
        }
      )
      expect(removeButton).toBeNull()
    })

    it('opens a confirmation dialog when remove is clicked for another user', async () => {
      const user = userEvent.setup()
      await renderUserManagement()

      const contribRow = screen.getByText('contrib@akli.dev').closest('li')
      const removeButton = within(contribRow as HTMLElement).getByRole(
        'button',
        {
          name: /remove/i,
        }
      )

      await user.click(removeButton)

      expect(screen.getByRole('dialog')).toBeInTheDocument()
    })

    it('calls removeUser after confirming and shows a success toast', async () => {
      const user = userEvent.setup()
      await renderUserManagement()

      const contribRow = screen.getByText('contrib@akli.dev').closest('li')
      const removeButton = within(contribRow as HTMLElement).getByRole(
        'button',
        {
          name: /remove/i,
        }
      )
      await user.click(removeButton)

      const confirmButton = screen.getByRole('button', { name: /confirm/i })

      // After removal, fetchUsers should return the reduced list
      vi.mocked(fetchUsers).mockResolvedValueOnce([adminUser, pendingUser])

      // Confirming triggers a refresh, which remounts and refetches
      // (suspends again).
      await act(async () => {
        await user.click(confirmButton)
      })

      expect(removeUser).toHaveBeenCalledWith('token-123', 'user-contrib')

      // User disappears from the list
      expect(screen.queryByText('contrib@akli.dev')).not.toBeInTheDocument()

      // Success toast
      const toast = await screen.findByRole('button', { name: /removed/i })
      expect(toast).toBeInTheDocument()
    })
  })

  describe('accessibility', () => {
    it('renders the populated user list with no detectable axe violations', async () => {
      const { container } = await renderUserManagement()

      expect(screen.getByText('admin@akli.dev')).toBeInTheDocument()
      expect(await axe(container)).toHaveNoViolations()
    })

    it('renders the invite form with no detectable axe violations', async () => {
      const user = userEvent.setup()
      const { container } = await renderUserManagement()

      await user.click(screen.getByRole('button', { name: /invite user/i }))
      expect(screen.getByLabelText(/email/i)).toBeInTheDocument()

      expect(await axe(container)).toHaveNoViolations()
    })

    it('renders the remove-user confirmation dialog with no detectable axe violations', async () => {
      const user = userEvent.setup()
      const { container } = await renderUserManagement()

      const contribRow = screen.getByText('contrib@akli.dev').closest('li')
      const removeButton = within(contribRow as HTMLElement).getByRole(
        'button',
        {
          name: /remove/i,
        }
      )
      await user.click(removeButton)
      expect(screen.getByRole('dialog')).toBeInTheDocument()

      expect(await axe(container)).toHaveNoViolations()
    })
  })
})
