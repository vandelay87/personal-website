import { Link, Skeleton, Typography } from '@akli-dev/ui'
import ingredientStyles from '@components/RecipeIngredients/RecipeIngredients.module.css'
import stepStyles from '@components/RecipeSteps/RecipeSteps.module.css'
import type { FC } from 'react'

import styles from './RecipeDetailView.module.css'

const INGREDIENT_WIDTHS = ['62%', '48%', '70%', '40%', '56%']
const STEP_LINES = [
  ['100%', '92%', '40%'],
  ['100%', '64%'],
  ['96%', '100%', '52%'],
]

export interface RecipeDetailViewSkeletonProps {
  /**
   * The region's status line, shown in the meta line's position. Leave it
   * out when the page already has one elsewhere (RecipePreview's banner).
   */
  status?: string
}

/**
 * `RecipeDetailView`'s layout with Skeleton blocks in place of the recipe,
 * for while it loads. Everything but the back link and `status` is hidden
 * from assistive tech.
 */
const RecipeDetailViewSkeleton: FC<RecipeDetailViewSkeletonProps> = ({
  status,
}) => (
  <article className={styles.article}>
    <Link
      to="/recipes"
      icon="←"
      iconSide="left"
      nudge="left"
      className={styles.backLink}
    >
      All recipes
    </Link>

    <figure className={styles.hero} aria-hidden="true">
      <Skeleton aspectRatio="16/10" radius="var(--radius-xl)" />
    </figure>

    <div className={styles.header}>
      <Typography
        variant="heading1"
        className={styles.title}
        aria-hidden="true"
      >
        <Skeleton shape="text" width="68%" />
      </Typography>
      {status ? (
        <p className={styles.meta} role="status">
          {status}
        </p>
      ) : (
        <p className={styles.meta}>
          <Skeleton shape="text" width="min(100%, 320px)" />
        </p>
      )}
      <ul className={styles.tags} aria-hidden="true">
        <li>
          <Skeleton width="64px" height="29px" />
        </li>
        <li>
          <Skeleton width="52px" height="29px" />
        </li>
      </ul>
      <Typography
        variant="bodyLarge"
        className={styles.intro}
        aria-hidden="true"
      >
        <Skeleton shape="text" />
        <Skeleton shape="text" width="58%" />
      </Typography>
    </div>

    <hr className={styles.divider} aria-hidden="true" />

    <div className={styles.grid} aria-hidden="true">
      <div className={styles.ingredientsPanel}>
        <div className={styles.ingredientsHead}>
          <Typography variant="heading2" className={styles.ingredientsHeading}>
            <Skeleton shape="text" width="110px" />
          </Typography>
        </div>
        <p className={styles.ingredientsHint}>
          <Skeleton shape="text" width="150px" />
        </p>
        <ul className={ingredientStyles.list}>
          {INGREDIENT_WIDTHS.map((width) => (
            <li key={width} className={ingredientStyles.item}>
              <span className={ingredientStyles.row}>
                <span className={ingredientStyles.name}>
                  <Skeleton shape="text" width={width} />
                </span>
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <Typography variant="heading2" className={styles.methodHeading}>
          <Skeleton shape="text" width="120px" />
        </Typography>
        <p className={styles.stepsLabel}>
          <Skeleton shape="text" width="64px" />
        </p>
        <ol className={stepStyles.list}>
          {STEP_LINES.map((lines, index) => (
            // oxlint-disable-next-line react/no-array-index-key
            <li key={index} className={stepStyles.item}>
              <div className={stepStyles.content}>
                <Typography variant="body" className={stepStyles.text}>
                  {lines.map((width, lineIndex) => (
                    // oxlint-disable-next-line react/no-array-index-key
                    <Skeleton key={lineIndex} shape="text" width={width} />
                  ))}
                </Typography>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  </article>
)

export default RecipeDetailViewSkeleton
