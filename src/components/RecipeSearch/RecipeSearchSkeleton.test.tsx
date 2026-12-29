import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";

import RecipeSearchSkeleton from "./RecipeSearchSkeleton";

describe("RecipeSearchSkeleton", () => {
  it("is hidden from assistive tech and exposes no search box", async () => {
    const { container } = render(<RecipeSearchSkeleton />);

    expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelector("input")).not.toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });
});
