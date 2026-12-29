import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";

import RecipeTagFilterSkeleton from "./RecipeTagFilterSkeleton";

describe("RecipeTagFilterSkeleton", () => {
  it("is hidden from assistive tech and exposes no filter buttons", async () => {
    const { container } = render(<RecipeTagFilterSkeleton />);

    expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelector("button")).not.toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });
});
