import { Skeleton } from "@akli-dev/ui";
import type { FC } from "react";

import styles from "./RecipeSearch.module.css";

/**
 * `RecipeSearch`'s pill-shaped field as a Skeleton, for while the recipes
 * load. Hidden from assistive tech: the page supplies the status line.
 */
const RecipeSearchSkeleton: FC = () => (
  <div className={styles.wrapper} aria-hidden="true">
    {/* 47px: the rendered height of Input's field. */}
    <Skeleton height="47px" radius="var(--radius-full)" />
  </div>
);

export default RecipeSearchSkeleton;
