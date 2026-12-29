import {
  Button,
  IconAlertCircle,
  Input,
  Skeleton,
  Typography,
  iconDelete,
  iconInvite,
  iconRetry,
  iconWarning,
} from '@akli-dev/ui'
import { handleSessionError, withSessionRecovery } from '@api/auth'
import { fetchUsers, inviteUser, removeUser, UserExistsError } from '@api/users'
import ConfirmDialog from '@components/ConfirmDialog'
import ErrorBoundary from '@components/ErrorBoundary'
import StateBox from '@components/StateBox'
import StatusBadge from '@components/StatusBadge'
import { useAuth } from '@contexts/AuthContext'
import { useToast } from '@contexts/ToastContext'
import type { AdminRole, AdminUser } from '@models/auth'
import {
  Suspense,
  use,
  useId,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react'
import { useNavigate } from 'react-router-dom'

import { useSuspenseResource } from '../../../hooks/useSuspenseResource'
import interactions from '../../../styles/interactions.module.css'
import text from '../../../styles/text.module.css'
import styles from './UserManagement.module.css'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const isValidEmail = (value: string): boolean =>
  EMAIL_PATTERN.test(value.trim())

const ROLE_OPTIONS: AdminRole[] = ['contributor', 'admin']

const ROLE_LABEL: Record<AdminRole, string> = {
  admin: 'Admin',
  contributor: 'Contributor',
}

const ROLE_HINT: Record<AdminRole, string> = {
  admin:
    'Admins can manage recipes and users, including inviting and removing people.',
  contributor:
    "Contributors can create and manage recipes, but can't manage users.",
}

const UserManagementError = ({ onRetry }: { onRetry: () => void }) => (
  <div className={styles.page}>
    <StateBox
      icon={iconWarning}
      heading="Couldn't load users"
      body="Something went wrong reaching the server. Check your connection and try again."
      action={{ label: 'Retry', onClick: onRetry, icon: iconRetry }}
    />
  </div>
)

// Shared by the loaded page and its loading skeleton so both keep the same
// header. While loading, the subtitle slot is the region's status line.
const UserManagementHeader = ({
  subtitle,
  loading = false,
  action,
}: {
  subtitle: ReactNode
  loading?: boolean
  action?: ReactNode
}) => (
  <div className={styles.header}>
    <div>
      <Typography variant="heading1" className={styles.heading}>
        Users
      </Typography>
      <Typography
        variant="body"
        className={styles.subtitle}
        role={loading ? 'status' : undefined}
      >
        {subtitle}
      </Typography>
    </div>
    {action}
  </div>
)

// Varied widths so the rows don't read as a barcode. `role` matches the
// Admin / Contributor pill widths; rows with `remove` hold the Remove
// button's slot, as every row but the viewer's own does.
const SKELETON_ROWS = [
  { email: '170px', role: '54px', remove: false },
  { email: '220px', role: '94px', remove: true },
  { email: '140px', role: '94px', remove: true },
]

// Same classes as the loaded rows, with Skeleton blocks in place of the
// content. The list is hidden from assistive tech; the header's status line
// speaks for the whole region.
const UserManagementLoading = () => (
  <div className={styles.page}>
    <UserManagementHeader
      subtitle="Loading users…"
      loading
      // Disabled until there's a list to invite into.
      action={
        <Button disabled iconLeft={iconInvite}>
          Invite user
        </Button>
      }
    />
    <ul className={styles.list} aria-hidden="true">
      {SKELETON_ROWS.map((row, index) => (
        // oxlint-disable-next-line react/no-array-index-key
        <li key={index} className={styles.row}>
          <div className={styles.rowMain}>
            <Skeleton shape="circle" width="36px" />
            <span className={styles.rowEmail}>
              <Skeleton shape="text" width={row.email} />
            </span>
          </div>
          <div className={styles.rowMeta}>
            <Skeleton
              width={row.role}
              height="24px"
              radius="var(--radius-full)"
            />
            <span className={styles.statusCell}>
              <Skeleton shape="text" width="72px" />
            </span>
            <div className={styles.rowActionSlot}>
              {row.remove && <Skeleton height="31px" radius="var(--radius)" />}
            </div>
          </div>
        </li>
      ))}
    </ul>
  </div>
)

const UserManagementContent = ({
  resource,
  onRefresh,
}: {
  resource: Promise<AdminUser[]>
  onRefresh: () => void
}) => {
  const users = use(resource)
  const { getAccessToken, logout, user: currentUser } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const emailInputId = useId()
  const emailErrorId = useId()

  const [inviteFormOpen, setInviteFormOpen] = useState(false)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole, setInviteRole] = useState<AdminRole>('contributor')
  const [inviteSubmitting, setInviteSubmitting] = useState(false)
  const [inviteError, setInviteError] = useState<string | null>(null)

  const [removeTarget, setRemoveTarget] = useState<AdminUser | null>(null)

  const resetInviteForm = () => {
    setInviteFormOpen(false)
    setInviteEmail('')
    setInviteRole('contributor')
    setInviteError(null)
  }

  const handleInviteSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!isValidEmail(inviteEmail) || inviteSubmitting) return

    const trimmedEmail = inviteEmail.trim()
    setInviteSubmitting(true)
    setInviteError(null)
    try {
      const token = await getAccessToken()
      await inviteUser(token, trimmedEmail, inviteRole)
      resetInviteForm()
      showToast(`Invite sent to ${trimmedEmail}`, 'success')
      onRefresh()
    } catch (err) {
      if (err instanceof UserExistsError) {
        setInviteError('User already exists')
      } else if (!handleSessionError(err, logout, navigate)) {
        setInviteError('Something went wrong. Please try again.')
      }
    } finally {
      setInviteSubmitting(false)
    }
  }

  const handleRemoveConfirm = async () => {
    if (!removeTarget) return
    const target = removeTarget
    setRemoveTarget(null)
    try {
      const token = await getAccessToken()
      await removeUser(token, target.userId)
      showToast(`User ${target.email} removed`, 'success')
      onRefresh()
    } catch (err) {
      if (!handleSessionError(err, logout, navigate)) {
        showToast('Failed to remove user', 'error')
      }
    }
  }

  const emailValid = isValidEmail(inviteEmail)
  const submitDisabled = !emailValid || inviteSubmitting

  const renderBody = () => (
    <>
      {inviteFormOpen && (
        <div className={styles.inviteCard}>
          <div className={styles.inviteCardHeader}>
            <Typography variant="heading2" className={styles.inviteHeading}>
              Invite a user
            </Typography>
            <button
              type="button"
              className={`${interactions.focusRing} ${styles.closeButton}`}
              onClick={resetInviteForm}
              aria-label="Close"
            >
              &#10005;
            </button>
          </div>

          <form
            className={styles.inviteForm}
            onSubmit={handleInviteSubmit}
            noValidate
          >
            <div className={styles.field}>
              <label htmlFor={emailInputId} className={styles.label}>
                Email address
              </label>
              <Input
                id={emailInputId}
                type="email"
                value={inviteEmail}
                onChange={(event) => {
                  setInviteEmail(event.target.value)
                  setInviteError(null)
                }}
                invalid={inviteError !== null}
                ariaDescribedBy={inviteError ? emailErrorId : undefined}
                autoComplete="email"
                required
              />
              {inviteError && (
                <Typography
                  variant="caption"
                  id={emailErrorId}
                  role="alert"
                  className={styles.fieldError}
                >
                  <IconAlertCircle size={13} ariaHidden />
                  {inviteError}
                </Typography>
              )}
            </div>

            <fieldset className={styles.roleField}>
              <legend className={styles.label}>Role</legend>
              <div className={styles.roleSeg}>
                {ROLE_OPTIONS.map((role) => (
                  <button
                    key={role}
                    type="button"
                    className={`${interactions.focusRing} ${styles.roleOption}`}
                    aria-pressed={inviteRole === role}
                    onClick={() => setInviteRole(role)}
                  >
                    {ROLE_LABEL[role]}
                  </button>
                ))}
              </div>
            </fieldset>

            <div className={styles.actionsField}>
              <span className={styles.actionsSpacer} aria-hidden="true">
                &nbsp;
              </span>
              <div className={styles.formActions}>
                <Button
                  onClick={resetInviteForm}
                  variant="outline"
                  className={styles.formActionButton}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={submitDisabled}
                  className={styles.formActionButton}
                  iconLeft={
                    inviteSubmitting ? (
                      <span
                        className={`${interactions.spinner} ${interactions.spinnerSm}`}
                        aria-hidden="true"
                      />
                    ) : undefined
                  }
                >
                  {inviteSubmitting ? 'Sending…' : 'Send invite'}
                </Button>
              </div>
            </div>
          </form>

          <Typography variant="caption" className={styles.roleHint}>
            {ROLE_HINT[inviteRole]}
          </Typography>
        </div>
      )}

      <ul className={styles.list}>
        {users.map((userRow) => {
          const isSelf = userRow.email === currentUser?.email
          const initial = (userRow.email[0] ?? '?').toUpperCase()
          return (
            <li key={userRow.userId} className={styles.row}>
              <div className={styles.rowMain}>
                <span className={styles.avatar} aria-hidden="true">
                  {initial}
                </span>
                <div className={styles.rowIdentity}>
                  <span className={styles.rowEmail}>{userRow.email}</span>
                  {isSelf && (
                    <span className={`${text.tagChipBase} ${styles.selfTag}`}>
                      You
                    </span>
                  )}
                </div>
              </div>
              <div className={styles.rowMeta}>
                <StatusBadge
                  dot={false}
                  tone={userRow.role === 'admin' ? 'accent' : 'neutral'}
                  shape="pill"
                >
                  {ROLE_LABEL[userRow.role]}
                </StatusBadge>
                <span
                  className={styles.statusCell}
                  data-status={userRow.status}
                >
                  <span className={styles.statusDot} aria-hidden="true" />
                  {userRow.status === 'confirmed' ? 'Confirmed' : 'Pending'}
                </span>
                <div className={styles.rowActionSlot}>
                  {!isSelf && (
                    <button
                      type="button"
                      className={`${interactions.focusRing} ${styles.removeAction}`}
                      onClick={() => setRemoveTarget(userRow)}
                      title="Remove user"
                    >
                      {iconDelete}
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </li>
          )
        })}
      </ul>

      <ConfirmDialog
        title="Remove user"
        danger
        open={removeTarget !== null}
        onConfirm={handleRemoveConfirm}
        onCancel={() => setRemoveTarget(null)}
        confirmLabel="Confirm"
      >
        {removeTarget &&
          `Remove ${removeTarget.email}? They will lose access immediately. This can't be undone.`}
      </ConfirmDialog>
    </>
  )

  // "person"/"people" is an irregular plural pluralize.ts can't produce
  // (it only appends "s" to the singular) — spelled out directly here.
  const subtitle =
    users.length === 1
      ? '1 person has access'
      : `${users.length} people have access`

  return (
    <div className={styles.page}>
      <UserManagementHeader
        subtitle={subtitle}
        action={
          !inviteFormOpen && (
            <Button
              onClick={() => setInviteFormOpen(true)}
              iconLeft={iconInvite}
            >
              Invite user
            </Button>
          )
        }
      />

      {renderBody()}
    </div>
  )
}

const UserManagement = () => {
  const { getAccessToken, logout } = useAuth()
  const navigate = useNavigate()
  const { resource, retryKey, refresh } = useSuspenseResource(() =>
    withSessionRecovery(
      (token) => fetchUsers(token),
      getAccessToken,
      logout,
      navigate
    )
  )

  return (
    <ErrorBoundary
      key={retryKey}
      renderFallback={() => <UserManagementError onRetry={refresh} />}
    >
      <Suspense fallback={<UserManagementLoading />}>
        <UserManagementContent resource={resource} onRefresh={refresh} />
      </Suspense>
    </ErrorBoundary>
  )
}

export default UserManagement
