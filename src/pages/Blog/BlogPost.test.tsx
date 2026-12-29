import { render, screen, within } from "@testing-library/react";
import React, { lazy } from "react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, it, expect, vi } from "vitest";
import { axe } from "vitest-axe";

import BlogPost from "./BlogPost";
import { HERO_IMAGE_SIZES, type lazyPosts, type PostMeta } from "./posts";

const mockPosts = await vi.hoisted(async () => {
  const { testPostHero } = await import("./posts/fixtures");
  const posts: PostMeta[] = [
    {
      title: "Test Post",
      date: "2026-04-06",
      description: "A test post.",
      tags: ["react", "aws"],
      slug: "test-post",
      readingTime: 3,
      hero: testPostHero,
    },
    {
      title: "Second Post",
      date: "2026-04-05",
      description: "A second post.",
      tags: ["react", "typescript"],
      slug: "second-post",
      readingTime: 5,
    },
    {
      title: "Third Post",
      date: "2026-04-04",
      description: "A third post.",
      tags: ["aws", "cdk"],
      slug: "third-post",
      readingTime: 4,
    },
    {
      title: "Unrelated Post",
      date: "2026-04-03",
      description: "An unrelated post.",
      tags: ["python", "django"],
      slug: "unrelated-post",
      readingTime: 2,
    },
  ];
  return posts;
});

const createLazyPost = (content: string, hasExternalLink = false) =>
  lazy(() =>
    Promise.resolve({
      default: ({ components }: { components?: Record<string, unknown> }) => {
        const LinkComponent = components?.a as
          | React.ComponentType<{
              href: string;
              children: React.ReactNode;
            }>
          | undefined;
        return (
          <div>
            {content}
            {hasExternalLink && LinkComponent && (
              <LinkComponent href="https://external.com">External Link</LinkComponent>
            )}
          </div>
        );
      },
    }),
  );

const mockLazyPosts = vi.hoisted(() => ({}) as typeof lazyPosts);

vi.mock(import("./posts"), async (importOriginal) => ({
  ...(await importOriginal()),
  posts: mockPosts,
  getPost: (slug: string) => mockPosts.find((p: PostMeta) => p.slug === slug),
  lazyPosts: mockLazyPosts,
}));

for (const post of mockPosts) {
  mockLazyPosts[post.slug] =
    post.slug === "test-post"
      ? createLazyPost("MDX content here", true)
      : createLazyPost(`Content for ${post.title}`);
}

mockLazyPosts["third-post"] = lazy(() =>
  Promise.resolve({
    default: ({ components }: { components?: Record<string, unknown> }) => {
      const PostImageComponent = components?.PostImage as React.ComponentType<{
        stem: string;
        alt: string;
      }>;
      return <PostImageComponent stem="diagram" alt="A diagram" />;
    },
  }),
);

vi.mock("@pages/NotFound", () => ({
  default: () => <div data-testid="not-found">404</div>,
}));

const renderWithRoute = (slug: string) => {
  return render(
    <MemoryRouter initialEntries={[`/blog/${slug}`]}>
      <Routes>
        <Route path="/blog/:slug" element={<BlogPost />} />
      </Routes>
    </MemoryRouter>,
  );
};

describe("BlogPost", () => {
  it("renders post title for valid slug", async () => {
    renderWithRoute("test-post");
    expect(screen.getByRole("heading", { level: 1, name: "Test Post" })).toBeInTheDocument();
  });

  it("renders post metadata", () => {
    renderWithRoute("test-post");
    expect(screen.getByText(/6 April 2026/)).toBeInTheDocument();
    expect(screen.getByText(/3 min read/)).toBeInTheDocument();
  });

  it("renders MDX content", async () => {
    renderWithRoute("test-post");
    expect(await screen.findByText("MDX content here")).toBeInTheDocument();
  });

  it("renders NotFound for invalid slug", () => {
    renderWithRoute("nonexistent");
    expect(screen.getByTestId("not-found")).toBeInTheDocument();
  });

  describe("hero image", () => {
    it("renders the frontmatter hero with its caption, requested with the shared sizes so it matches the SSR preload", () => {
      const hero = mockPosts[0].hero?.image;
      renderWithRoute("test-post");
      const img = screen.getByRole("img", { name: hero?.alt });
      expect(img).toHaveAttribute("src", hero?.src);
      expect(img).toHaveAttribute("srcset", hero?.srcSet);
      expect(img).toHaveAttribute("sizes", HERO_IMAGE_SIZES);
      expect(screen.getByText(hero?.caption ?? "")).toBeInTheDocument();
    });

    it("renders no hero image for a post without a hero", async () => {
      renderWithRoute("second-post");
      await screen.findByText("Content for Second Post");
      expect(screen.queryByRole("img")).not.toBeInTheDocument();
    });
  });

  describe("inline post images", () => {
    it("resolves a PostImage stem against the current post slug", async () => {
      renderWithRoute("third-post");
      const img = await screen.findByRole("img", { name: "A diagram" });
      expect(img).toHaveAttribute(
        "src",
        "https://images.akli.dev/blog/third-post/diagram-medium.webp",
      );
      expect(img).toHaveAttribute(
        "srcset",
        "https://images.akli.dev/blog/third-post/diagram-medium.webp 800w, https://images.akli.dev/blog/third-post/diagram-full.webp 1200w",
      );
    });
  });

  describe("back link", () => {
    it("renders a link back to the blog index", () => {
      renderWithRoute("test-post");
      const backLink = screen.getByRole("link", { name: /all posts/i });
      expect(backLink).toHaveAttribute("href", "/blog");
    });
  });

  describe("tags", () => {
    it("displays tags in the post header", () => {
      renderWithRoute("test-post");
      expect(screen.getByText("react")).toBeInTheDocument();
      expect(screen.getByText("aws")).toBeInTheDocument();
    });

    it("renders tags as a list of links to the filtered blog index", () => {
      renderWithRoute("test-post");
      const reactTagLink = screen.getByRole("link", { name: "react" });
      expect(reactTagLink).toHaveAttribute("href", "/blog?tag=react");
      expect(reactTagLink.closest("li")).toBeInTheDocument();
    });
  });

  describe("social share links", () => {
    it("renders Twitter/X share link with correct aria-label", async () => {
      renderWithRoute("test-post");
      await screen.findByText("MDX content here");
      const twitterLink = screen.getByRole("link", {
        name: /share on (twitter|x)/i,
      });
      expect(twitterLink).toBeInTheDocument();
    });

    it("renders LinkedIn share link with correct aria-label", async () => {
      renderWithRoute("test-post");
      await screen.findByText("MDX content here");
      const linkedinLink = screen.getByRole("link", {
        name: /share on linkedin/i,
      });
      expect(linkedinLink).toBeInTheDocument();
    });

    it("Twitter share link contains post title and URL", async () => {
      renderWithRoute("test-post");
      await screen.findByText("MDX content here");
      const twitterLink = screen.getByRole("link", {
        name: /share on (twitter|x)/i,
      });
      const href = twitterLink.getAttribute("href") ?? "";
      expect(href).toContain(encodeURIComponent("Test Post"));
      expect(href).toContain(encodeURIComponent("/blog/test-post"));
    });

    it("LinkedIn share link contains post URL", async () => {
      renderWithRoute("test-post");
      await screen.findByText("MDX content here");
      const linkedinLink = screen.getByRole("link", {
        name: /share on linkedin/i,
      });
      const href = linkedinLink.getAttribute("href") ?? "";
      expect(href).toContain(encodeURIComponent("/blog/test-post"));
    });
  });

  describe("related posts", () => {
    it("shows related posts with overlapping tags", async () => {
      renderWithRoute("test-post");
      await screen.findByText("MDX content here");
      // test-post has tags ['react', 'aws']
      // second-post shares 'react', third-post shares 'aws'
      expect(screen.getByText("Second Post")).toBeInTheDocument();
      expect(screen.getByText("Third Post")).toBeInTheDocument();
    });

    it("excludes the current post from related posts", async () => {
      renderWithRoute("test-post");
      await screen.findByText("MDX content here");
      const relatedSection = screen.getByRole("region", {
        name: /related posts/i,
      });
      expect(within(relatedSection).queryByText("Test Post")).not.toBeInTheDocument();
    });

    it("falls back to most recent posts when no tag overlap", async () => {
      renderWithRoute("unrelated-post");
      await screen.findByText("Content for Unrelated Post");
      // unrelated-post has tags ['python', 'django'] — no overlap with others
      // Should fall back to most recent posts (excluding current)
      expect(screen.getByText("Test Post")).toBeInTheDocument();
    });

    it("hides related posts when only one post exists", async () => {
      // Override mock to have only one post
      const original = [...mockPosts];
      mockPosts.length = 0;
      mockPosts.push(original[0]);

      renderWithRoute("test-post");
      await screen.findByText("MDX content here");
      expect(screen.queryByRole("region", { name: /related posts/i })).not.toBeInTheDocument();

      // Restore
      mockPosts.length = 0;
      mockPosts.push(...original);
    });
  });

  describe("external links", () => {
    it('opens external links in new tab with rel="noreferrer"', async () => {
      renderWithRoute("test-post");
      const externalLink = await screen.findByText("External Link");
      expect(externalLink.closest("a")).toHaveAttribute("target", "_blank");
      expect(externalLink.closest("a")).toHaveAttribute("rel", "noreferrer");
    });
  });

  describe("accessibility", () => {
    it("renders content with no detectable axe violations", async () => {
      const { container } = renderWithRoute("test-post");
      await screen.findByText("MDX content here");

      expect(await axe(container)).toHaveNoViolations();
    });
  });
});
