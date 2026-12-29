import { Skeleton, Typography } from "@akli-dev/ui";
import type { FC } from "react";

import type { RecipeCardProps } from "./RecipeCard";

import styles from "./RecipeCard.module.css";

// Title line widths, rotated by `index`. Most recipe titles wrap to two
// lines at card width, so most placeholders take two lines too: that keeps
// card heights the same when the real cards arrive.
const TITLE_LINES = [
  ["70%"],
  ["100%", "55%"],
  ["100%", "40%"],
  ["100%", "30%"],
  ["85%", "50%"],
  ["100%", "62%"],
];

export interface RecipeCardSkeletonProps extends Pick<RecipeCardProps, "hideTags" | "hideMeta"> {
  /** The card's position in its grid, so neighbouring cards vary. */
  index?: number;
}

/**
 * `RecipeCard`'s layout with Skeleton blocks in place of the recipe, for
 * while it loads. The whole card is hidden from assistive tech: the page
 * supplies the region's status line.
 */
const RecipeCardSkeleton: FC<RecipeCardSkeletonProps> = ({
  hideTags = false,
  hideMeta = false,
  index = 0,
}) => (
  <article className={styles.card} aria-hidden="true">
    <div className={styles.imageWrapper}>
      {/* Square corners, like the real image: the card's own radius and
          overflow round the top edge. */}
      <Skeleton aspectRatio="16/9" radius="0" />
    </div>

    <div className={styles.body}>
      <Typography variant="heading3" as="h2" className={styles.title}>
        {TITLE_LINES[index % TITLE_LINES.length].map((width, line) => (
          // oxlint-disable-next-line react/no-array-index-key
          <Skeleton key={line} shape="text" width={width} />
        ))}
      </Typography>

      {!hideTags && (
        <div className={styles.tags}>
          <Skeleton width="56px" height="26px" radius="var(--radius-sm)" />
          <Skeleton width="44px" height="26px" radius="var(--radius-sm)" />
        </div>
      )}

      {!hideMeta && (
        <div className={styles.meta}>
          <Skeleton shape="text" width="80%" />
        </div>
      )}
    </div>
  </article>
);

export default RecipeCardSkeleton;
