import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";

import RecipeDetailViewSkeleton from "./RecipeDetailViewSkeleton";

describe("RecipeDetailViewSkeleton", () => {
  it("keeps the back link and hides every placeholder from assistive tech", async () => {
    const { container } = render(
      <MemoryRouter>
        <RecipeDetailViewSkeleton />
      </MemoryRouter>,
    );

    expect(screen.getByRole("link", { name: /all recipes/i })).toBeInTheDocument();
    // Only the link is exposed: no empty headings or lists.
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("shows the page's status line in the meta position when given one", async () => {
    const { container } = render(
      <MemoryRouter>
        <RecipeDetailViewSkeleton status="Loading recipe…" />
      </MemoryRouter>,
    );

    expect(screen.getByRole("status")).toHaveTextContent("Loading recipe…");
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
    expect(screen.queryByRole("separator")).not.toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });
});
