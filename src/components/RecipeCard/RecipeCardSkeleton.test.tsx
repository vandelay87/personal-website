import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";

import RecipeCardSkeleton from "./RecipeCardSkeleton";

import styles from "./RecipeCard.module.css";

describe("RecipeCardSkeleton", () => {
  it("hides the whole card from assistive tech", async () => {
    const { container } = render(<RecipeCardSkeleton />);

    expect(container.querySelector("article")).toHaveAttribute("aria-hidden", "true");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("shows tag and meta placeholders by default, like RecipeCard", () => {
    const { container } = render(<RecipeCardSkeleton />);

    expect(container.querySelector(`.${styles.tags}`)).toBeInTheDocument();
    expect(container.querySelector(`.${styles.meta}`)).toBeInTheDocument();
  });

  it("drops the tag and meta placeholders when hidden, like RecipeCard", () => {
    const { container } = render(<RecipeCardSkeleton hideTags hideMeta />);

    expect(container.querySelector(`.${styles.tags}`)).not.toBeInTheDocument();
    expect(container.querySelector(`.${styles.meta}`)).not.toBeInTheDocument();
  });
});
