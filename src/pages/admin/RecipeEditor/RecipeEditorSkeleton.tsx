import { Link, Skeleton, Typography } from '@akli-dev/ui'
import type { FC } from 'react'

import interactions from '../../../styles/interactions.module.css'
import text from '../../../styles/text.module.css'
import styles from './RecipeEditor.module.css'

const SkeletonField: FC<{
  labelWidth: string
  height?: string
  hint?: boolean
}> = ({ labelWidth, height = '45px', hint = false }) => (
  <div className={styles.field}>
    <span className={styles.fieldLabel}>
      <Skeleton shape="text" width={labelWidth} />
    </span>
    <Skeleton height={height} radius="var(--radius-md)" />
    {hint && (
      <div className={styles.slugHintRow}>
        <p className={`${styles.hint} ${styles.skeletonHint}`}>
          <Skeleton shape="text" width="100%" />
        </p>
      </div>
    )}
  </div>
)

/**
 * The editor's major blocks (title bar, basics, cover, timing, rail) with
 * Skeleton blocks in place of the form, for while the recipe loads or the
 * draft is created. Built from the editor's own classes; no per-control
 * detail. The status line sits in the title bar where the status badge goes.
 */
const RecipeEditorSkeleton: FC = () => (
  <div className={styles.container}>
    <Link
      to="/admin/recipes"
      icon="←"
      iconSide="left"
      nudge="left"
      className={`${interactions.focusRing} ${text.metaText} ${styles.backLink}`}
    >
      Back to recipes
    </Link>

    <div className={styles.titleBar}>
      <Typography
        variant="heading1"
        className={styles.pageHeading}
        aria-hidden="true"
      >
        <Skeleton shape="text" width="140px" />
      </Typography>
      <p role="status" className={styles.hint}>
        Loading recipe…
      </p>
    </div>

    <div className={styles.editorGrid} aria-hidden="true">
      <div className={styles.formColumn}>
        <div className={styles.basics}>
          <SkeletonField labelWidth="32px" />
          <SkeletonField labelWidth="64px" hint />
          <SkeletonField labelWidth="36px" height="84px" />
        </div>

        {/* fieldset/legend like the real sections: the divider runs
            through the legend, which a div and span wouldn't do. */}
        <fieldset className={styles.section}>
          <legend className={styles.sectionLabel}>
            <Skeleton shape="text" width="96px" />
          </legend>
          <Skeleton aspectRatio="16/9" radius="var(--radius-lg)" />
        </fieldset>

        <fieldset className={styles.sectionTight}>
          <legend className={styles.sectionLabel}>
            <Skeleton shape="text" width="60px" />
          </legend>
          <div className={styles.metadataRow}>
            <SkeletonField labelWidth="56px" />
            <SkeletonField labelWidth="64px" />
            <SkeletonField labelWidth="52px" />
          </div>
        </fieldset>
      </div>

      <div className={styles.rail}>
        <div className={styles.railCard}>
          <div className={styles.autosaveRow}>
            <Skeleton width="96px" height="16px" />
          </div>
          <div className={styles.divider} />
          <div className={styles.actionsCol}>
            <Skeleton height="46px" radius="var(--radius-md)" />
            <Skeleton height="46px" radius="var(--radius-md)" />
          </div>
          <Skeleton height="39px" radius="var(--radius-md)" />
        </div>
      </div>
    </div>
  </div>
)

export default RecipeEditorSkeleton
