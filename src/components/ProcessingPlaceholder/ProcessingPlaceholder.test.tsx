import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import ProcessingPlaceholder from "./ProcessingPlaceholder";

import styles from "./ProcessingPlaceholder.module.css";

describe("ProcessingPlaceholder", () => {
  it('renders the default "Processing image…" caption', () => {
    render(<ProcessingPlaceholder />);

    expect(screen.getByText(/processing image/i)).toBeInTheDocument();
  });

  it("renders the overridden caption and hides the default", () => {
    render(<ProcessingPlaceholder caption="Resizing cover…" />);

    expect(screen.getByText("Resizing cover…")).toBeInTheDocument();
    expect(screen.queryByText(/processing image/i)).not.toBeInTheDocument();
  });

  it("keeps the caption visible by default and screen-reader-only when small", () => {
    const { rerender } = render(<ProcessingPlaceholder />);
    expect(screen.getByText(/processing image/i)).not.toHaveClass("sr-only");

    rerender(<ProcessingPlaceholder small />);
    expect(screen.getByText(/processing image/i)).toHaveClass("sr-only");
  });

  it("does not carry aria-live on its root or any descendant", () => {
    const { container } = render(<ProcessingPlaceholder />);

    const root = container.firstElementChild;
    expect(root).not.toBeNull();
    expect(root).not.toHaveAttribute("aria-live");

    // Announcements are routed via a page-level region (see PRD) —
    // no descendant of the placeholder should carry aria-live either.
    const descendantsWithAriaLive = container.querySelectorAll("[aria-live]");
    expect(descendantsWithAriaLive).toHaveLength(0);
  });

  it("forwards the className prop to its outer element", () => {
    const { container } = render(<ProcessingPlaceholder className="foo" />);

    const root = container.firstElementChild;
    expect(root).toHaveClass("foo");
  });

  it("sizes its frame by aspectRatio and height and fills it with a hidden Skeleton", () => {
    const { container } = render(<ProcessingPlaceholder aspectRatio="16/9" height="120px" />);

    const inner = container.querySelector(`.${styles.inner}`) as HTMLElement | null;
    expect(inner).not.toBeNull();
    expect(inner).toHaveStyle({ aspectRatio: "16/9", height: "120px" });

    const skeleton = inner?.firstElementChild as HTMLElement | null;
    expect(skeleton).not.toBeNull();
    expect(skeleton).toHaveAttribute("aria-hidden", "true");
    expect(skeleton).toHaveStyle({ height: "100%" });
  });
});
