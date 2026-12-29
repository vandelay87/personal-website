import { Skeleton } from "@akli-dev/ui";
import type { FC } from "react";

import styles from "./RecipeTagFilter.module.css";

// "All" plus chips sized like the live tag list (as of Dec 2026), so the
// row wraps the same way at every width when the real chips arrive. Re-measure
// if the tag list changes a lot.
const CHIP_WIDTHS = [
  47, 118, 89, 89, 82, 96, 103, 118, 103, 103, 89, 103, 82, 96, 103, 103, 103, 82, 89, 82, 125,
];

/**
 * `RecipeTagFilter`'s chip row as Skeletons, for while the recipes (and
 * their tags) load. Hidden from assistive tech: the page supplies the
 * status line.
 */
const RecipeTagFilterSkeleton: FC = () => (
  <div className={styles.wrapper} aria-hidden="true">
    {CHIP_WIDTHS.map((width, index) => (
      // 24px: the rendered height of a Tag chip.
      <Skeleton
        // oxlint-disable-next-line react/no-array-index-key
        key={index}
        width={`${width}px`}
        height="24px"
        radius="var(--radius-sm)"
      />
    ))}
  </div>
);

export default RecipeTagFilterSkeleton;
