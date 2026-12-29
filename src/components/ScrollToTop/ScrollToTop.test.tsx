import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter, useSearchParams } from "react-router-dom";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

import ScrollToTop from "./ScrollToTop";

const mockNavigationType = vi.fn(() => "PUSH");

vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual("react-router-dom");
  return {
    ...actual,
    useNavigationType: () => mockNavigationType(),
  };
});

const renderWithRouter = (initialPath: string) => {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <main id="main" tabIndex={-1} />
      <ScrollToTop />
    </MemoryRouter>,
  );
};

// jsdom has no scrollIntoView, so the anchor gets a stub alongside a focus spy.
const makeAnchorElement = () => {
  const element = document.createElement("section");
  const scrollIntoView = vi.fn();
  element.scrollIntoView = scrollIntoView;
  const focus = vi.spyOn(element, "focus");
  return { element, scrollIntoView, focus };
};

describe("ScrollToTop", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockNavigationType.mockReturnValue("PUSH");
    vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("scrolls to top on PUSH navigation", () => {
    renderWithRouter("/apps");
    expect(window.scrollTo).toHaveBeenCalledWith(0, 0);
  });

  it("moves focus to #main on PUSH navigation", () => {
    renderWithRouter("/apps");
    expect(document.activeElement).toBe(document.getElementById("main"));
  });

  it("does not scroll on POP navigation (back/forward)", () => {
    mockNavigationType.mockReturnValue("POP");
    renderWithRouter("/apps");
    expect(window.scrollTo).not.toHaveBeenCalled();
  });

  it("does not move focus to #main on POP navigation (back/forward)", () => {
    mockNavigationType.mockReturnValue("POP");
    renderWithRouter("/apps");
    expect(document.activeElement).not.toBe(document.getElementById("main"));
  });

  it("scrolls to top on REPLACE navigation", () => {
    mockNavigationType.mockReturnValue("REPLACE");
    renderWithRouter("/apps");
    expect(window.scrollTo).toHaveBeenCalledWith(0, 0);
  });

  it("scrolls to anchor element when hash is present", () => {
    const { element, scrollIntoView } = makeAnchorElement();
    const querySelector = vi.spyOn(document, "querySelector").mockReturnValue(element);

    renderWithRouter("/apps#section");

    expect(querySelector).toHaveBeenCalledWith("#section");
    expect(scrollIntoView).toHaveBeenCalled();
    expect(window.scrollTo).not.toHaveBeenCalled();
    expect(document.activeElement).not.toBe(document.getElementById("main"));
  });

  it("moves focus to the anchor element when hash is present", () => {
    const { element, focus } = makeAnchorElement();
    vi.spyOn(document, "querySelector").mockReturnValue(element);

    renderWithRouter("/apps#section");

    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
  });

  it("scrolls to top when hash element does not exist", () => {
    const querySelector = vi.spyOn(document, "querySelector").mockReturnValue(null);

    renderWithRouter("/apps#nonexistent");

    expect(querySelector).toHaveBeenCalledWith("#nonexistent");
    expect(window.scrollTo).toHaveBeenCalledWith(0, 0);
  });

  it("does not scroll to top when only the search string changes on the same route (e.g. a filter chip)", () => {
    // Mirrors real router behavior: a fresh load starts as POP, and the
    // first PUSH (e.g. a tag filter click) flips it to PUSH, where it then
    // stays for subsequent PUSH navigations too.
    let navType: "POP" | "PUSH" = "POP";
    mockNavigationType.mockImplementation(() => navType);

    const SetTagButton = () => {
      const [, setSearchParams] = useSearchParams();
      return <button onClick={() => setSearchParams({ tag: "Italian" })}>set tag</button>;
    };

    render(
      <MemoryRouter initialEntries={["/recipes"]}>
        <main id="main" tabIndex={-1} />
        <SetTagButton />
        <ScrollToTop />
      </MemoryRouter>,
    );

    expect(window.scrollTo).not.toHaveBeenCalled();

    navType = "PUSH";
    fireEvent.click(screen.getByRole("button", { name: "set tag" }));

    expect(window.scrollTo).not.toHaveBeenCalled();
    expect(document.activeElement).not.toBe(document.getElementById("main"));
  });

  it("does not scroll to anchor on POP navigation with hash", () => {
    mockNavigationType.mockReturnValue("POP");
    const querySpy = vi.spyOn(document, "querySelector");

    renderWithRouter("/apps#section");

    expect(querySpy).not.toHaveBeenCalled();
    expect(window.scrollTo).not.toHaveBeenCalled();
  });

  it("scrolls to top when hash is an invalid CSS selector", () => {
    vi.spyOn(document, "querySelector").mockImplementation(() => {
      throw new DOMException("Invalid selector");
    });

    renderWithRouter("/apps#123invalid");

    expect(window.scrollTo).toHaveBeenCalledWith(0, 0);
  });
});
