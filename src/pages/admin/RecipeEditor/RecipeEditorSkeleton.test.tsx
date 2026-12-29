import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";

import RecipeEditorSkeleton from "./RecipeEditorSkeleton";

describe("RecipeEditorSkeleton", () => {
  it("renders one status line, the back link, and no form controls", async () => {
    const { container } = render(
      <MemoryRouter>
        <RecipeEditorSkeleton />
      </MemoryRouter>,
    );

    expect(screen.getByRole("status")).toHaveTextContent("Loading recipe…");
    expect(screen.getByRole("link", { name: /back to recipes/i })).toBeInTheDocument();
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
    expect(screen.queryByRole("group")).not.toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });
});
