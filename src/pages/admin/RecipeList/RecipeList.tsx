import {
  IconPlus,
  IconPreview,
  Link,
  Skeleton,
  Typography,
  iconDelete,
  iconDocument,
  iconEdit,
  iconPublish,
  iconRetry,
  iconUnpublish,
  iconWarning,
} from '@akli-dev/ui'
import { handleSessionError, withSessionRecovery } from '@api/auth'
import {
  deleteRecipe,
  fetchAllRecipes,
  publishRecipe,
  unpublishRecipe,
} from '@api/recipes'
import ConfirmDialog from '@components/ConfirmDialog'
import ErrorBoundary from '@components/ErrorBoundary'
import StateBox from '@components/StateBox'
import StatusBadge from '@components/StatusBadge'
import { useAuth } from '@contexts/AuthContext'
import { useToast } from '@contexts/ToastContext'
import type { Recipe } from '@models/recipe'
import {
  Suspense,
  use,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

import { useSuspenseResource } from '../../../hooks/useSuspenseResource'
import interactions from '../../../styles/interactions.module.css'
import stateBox from '../../../styles/stateBox.module.css'
import text from '../../../styles/text.module.css'
import { pluralize } from '../../../utils/pluralize'
import { relativeUpdatedLabel } from '../../../utils/relativeTime'
import styles from './RecipeList.module.css'

// Hoisted so every row in the list below reuses the same element by
// reference instead of mounting a fresh IconPreview per row per render.
const iconPreviewAction = <IconPreview size={14} />

const RecipeListError = ({ onRetry }: { onRetry: () => void }) => (
  <StateBox
    icon={iconWarning}
    heading="Couldn't load recipes"
    body="Something went wrong reaching the server. Check your connection and try again."
    action={{ label: 'Retry', onClick: onRetry, icon: iconRetry }}
  />
)

// Shared by the loaded page and its loading skeleton so both keep the same
// header. While loading, the subtitle slot is the region's status line.
const RecipeListHeader = ({
  subtitle,
  loading = false,
}: {
  subtitle: ReactNode
  loading?: boolean
}) => (
  <div className={styles.header}>
    <div>
      <Typography variant="heading1" className={styles.heading}>
        Recipes
      </Typography>
      <Typography
        variant="body"
        className={styles.subtitle}
        role={loading ? 'status' : undefined}
      >
        {subtitle}
      </Typography>
    </div>
    <Link to="/admin/recipes/new" variant="solid" className={styles.newButton}>
      <IconPlus size={15} />
      New recipe
    </Link>
  </div>
)

const RecipeListContent = ({
  resource,
  onRefresh,
}: {
  resource: Promise<Recipe[]>
  onRefresh: () => void
}) => {
  const recipes = use(resource)
  const { getAccessToken, logout } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const [deleteTarget, setDeleteTarget] = useState<Recipe | null>(null)
  const [mutationError, setMutationError] = useState<Error | null>(null)

  // Surfaces a mutation failure (publish/delete, run outside render) to the
  // nearest ErrorBoundary — errors thrown from event handlers aren't caught
  // automatically, so this re-throws during the next render instead.
  if (mutationError) throw mutationError

  const sortedRecipes = useMemo(
    () =>
      [...recipes].sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      ),
    [recipes]
  )

  useEffect(() => {
    const state = location.state as { accessDenied?: boolean } | null
    if (state?.accessDenied) {
      showToast('Access denied', 'error')
      navigate(location.pathname, { replace: true, state: null })
    }
    // oxlint-disable-next-line react/exhaustive-deps
  }, [])

  const handlePublish = async (recipe: Recipe) => {
    try {
      const token = await getAccessToken()
      if (recipe.status === 'published') {
        await unpublishRecipe(token, recipe.id)
      } else {
        await publishRecipe(token, recipe.id)
      }
      onRefresh()
    } catch (err) {
      if (!handleSessionError(err, logout, navigate)) {
        setMutationError(
          err instanceof Error ? err : new Error('Failed to update recipe')
        )
      }
    }
  }

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return
    try {
      const token = await getAccessToken()
      await deleteRecipe(token, deleteTarget.id)
      setDeleteTarget(null)
      onRefresh()
    } catch (err) {
      if (!handleSessionError(err, logout, navigate)) {
        setMutationError(
          err instanceof Error ? err : new Error('Failed to delete recipe')
        )
      }
    }
  }

  const renderBody = () => {
    if (sortedRecipes.length === 0) {
      return (
        <div className={`${stateBox.box} ${styles.emptyBox}`}>
          <div className={`${stateBox.icon} ${styles.emptyIcon}`}>
            {iconDocument}
          </div>
          <Typography variant="heading2" className={stateBox.heading}>
            No recipes yet
          </Typography>
          <Typography variant="body" className={stateBox.body}>
            Your kitchen is empty. Create your first recipe to start building
            the collection.
          </Typography>
          <Link
            to="/admin/recipes/new"
            variant="solid"
            className={styles.newButton}
          >
            <IconPlus size={15} />
            Create your first recipe
          </Link>
        </div>
      )
    }

    const now = new Date()

    return (
      <ul className={styles.list}>
        {sortedRecipes.map((recipe) => {
          const isPublished = recipe.status === 'published'
          return (
            <li key={recipe.id} className={styles.row}>
              <div className={styles.rowMain}>
                <div className={styles.rowTop}>
                  <StatusBadge tone={isPublished ? 'success' : 'warning'}>
                    {isPublished ? 'Published' : 'Draft'}
                  </StatusBadge>
                  <Typography variant="heading2" className={styles.rowTitle}>
                    {recipe.title}
                  </Typography>
                </div>
                <ul className={styles.rowMeta}>
                  {recipe.tags.map((tag) => (
                    <li
                      key={tag}
                      className={`${text.tagChipBase} ${styles.tagChip}`}
                    >
                      {tag}
                    </li>
                  ))}
                  <li className={styles.updatedLabel}>
                    {relativeUpdatedLabel(recipe.updatedAt, now)}
                  </li>
                </ul>
              </div>
              <div className={styles.rowActions}>
                <Link
                  to={`/admin/recipes/${recipe.id}/edit`}
                  className={`${interactions.focusRing} ${styles.actionButton}`}
                  nudge="none"
                >
                  {iconEdit}
                  Edit
                </Link>
                <Link
                  to={`/admin/recipes/${recipe.id}/preview`}
                  className={`${interactions.focusRing} ${styles.actionButton}`}
                  nudge="none"
                >
                  {iconPreviewAction}
                  Preview
                </Link>
                <button
                  type="button"
                  className={`${interactions.focusRing} ${styles.actionButton} ${styles.publishAction}`}
                  onClick={() => handlePublish(recipe)}
                >
                  {isPublished ? iconUnpublish : iconPublish}
                  {isPublished ? 'Unpublish' : 'Publish'}
                </button>
                <button
                  type="button"
                  className={`${interactions.focusRing} ${styles.actionButton} ${styles.deleteAction}`}
                  onClick={() => setDeleteTarget(recipe)}
                >
                  {iconDelete}
                  Delete
                </button>
              </div>
            </li>
          )
        })}
      </ul>
    )
  }

  return (
    <div className={styles.page}>
      <RecipeListHeader subtitle={pluralize(sortedRecipes.length, 'recipe')} />

      {renderBody()}

      <ConfirmDialog
        title="Delete recipe"
        danger
        open={deleteTarget !== null}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      >
        Are you sure you want to delete &quot;{deleteTarget?.title ?? ''}
        &quot;?
      </ConfirmDialog>
    </div>
  )
}

// Varied widths so the rows don't read as a barcode. `tags` are chip widths.
const SKELETON_ROWS = [
  { title: '60%', tags: ['58px', '72px'], updated: '92px' },
  { title: '45%', tags: ['66px'], updated: '78px' },
  { title: '70%', tags: ['52px', '80px', '62px'], updated: '100px' },
  { title: '52%', tags: ['74px', '56px'], updated: '86px' },
]
// Measured from the real Edit / Preview (links) and Publish / Delete
// (buttons), so the skeleton rows wrap at the same widths the real ones do.
const SKELETON_ACTIONS = [
  { width: '67px', height: '34px' },
  { width: '91px', height: '34px' },
  { width: '96px', height: '31px' },
  { width: '83px', height: '31px' },
]

// Same classes as the loaded rows, with Skeleton blocks in place of the
// content. The list is hidden from assistive tech; the header's status line
// speaks for the whole region.
const RecipeListLoading = () => (
  <div className={styles.page}>
    <RecipeListHeader subtitle="Loading recipes…" loading />
    <ul className={styles.list} aria-hidden="true">
      {SKELETON_ROWS.map((row, index) => (
        // oxlint-disable-next-line react/no-array-index-key
        <li key={index} className={styles.row}>
          <div className={styles.rowMain}>
            <div className={`${styles.rowTop} ${styles.skeletonRowTop}`}>
              <Typography
                variant="heading2"
                className={`${styles.rowTitle} ${styles.skeletonTitle}`}
              >
                <Skeleton shape="text" width={row.title} />
              </Typography>
            </div>
            <ul className={styles.rowMeta}>
              {row.tags.map((width) => (
                <li key={width}>
                  <Skeleton
                    width={width}
                    height="25px"
                    radius="var(--radius-sm)"
                  />
                </li>
              ))}
              <li className={styles.updatedLabel}>
                <Skeleton shape="text" width={row.updated} />
              </li>
            </ul>
          </div>
          <div className={styles.rowActions}>
            {SKELETON_ACTIONS.map((action, actionIndex) => (
              // oxlint-disable-next-line react/no-array-index-key
              <Skeleton key={actionIndex} {...action} radius="var(--radius)" />
            ))}
          </div>
        </li>
      ))}
    </ul>
  </div>
)

const RecipeList = () => {
  const { getAccessToken, logout } = useAuth()
  const navigate = useNavigate()
  const { resource, retryKey, refresh } = useSuspenseResource(() =>
    withSessionRecovery(
      (token) => fetchAllRecipes(token),
      getAccessToken,
      logout,
      navigate
    )
  )

  return (
    <ErrorBoundary
      key={retryKey}
      renderFallback={() => <RecipeListError onRetry={refresh} />}
    >
      <Suspense fallback={<RecipeListLoading />}>
        <RecipeListContent resource={resource} onRefresh={refresh} />
      </Suspense>
    </ErrorBoundary>
  )
}

export default RecipeList
