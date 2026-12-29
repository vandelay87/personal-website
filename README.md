# personal-website

Personal portfolio site for [akli.dev](https://akli.dev). Built with React 19, TypeScript, Vite, and CSS Modules.

## Stack

- React 19 + TypeScript
- React Router v7 (SSR + client-side hydration)
- Vite 8
- CSS Modules with design tokens
- `@akli-dev/ui` — shared design-system components and tokens
- MDX blog with Shiki syntax highlighting
- Vitest + Testing Library
- pnpm

## Getting started

```bash
pnpm install
pnpm dev
```

## Scripts

| Command                   | Description                                                                 |
| ------------------------- | --------------------------------------------------------------------------- |
| `pnpm dev`                | Start dev server                                                            |
| `pnpm build:prod`         | Production build                                                            |
| `pnpm build:dev`          | Dev build (robots disallow all)                                             |
| `pnpm test`               | Run tests                                                                   |
| `pnpm test:watch`         | Run tests in watch mode                                                     |
| `pnpm test:coverage`      | Run tests with coverage                                                     |
| `pnpm lint`               | Lint with Oxlint, failing on warnings                                       |
| `pnpm lint:fix`           | Lint with Oxlint and apply fixes                                            |
| `pnpm format`             | Format with Oxfmt                                                           |
| `pnpm check:format`       | Check formatting with Oxfmt                                                 |
| `pnpm typecheck`          | Type-check with `tsc`                                                       |
| `pnpm resize:blog-images` | Resize source blog `.webp` images into variants and record their dimensions |

## Project structure

```
src/
  components/    # Reusable components (<Name>/<Name>.tsx + index.ts)
  pages/         # Route pages (Home, Apps, Blog, Recipes, RecipeDetail, NotFound, admin/*)
  api/           # API service layers (recipes, auth, users)
  types/         # Shared TypeScript interfaces and the blog image dimensions manifest
  contexts/      # React contexts (RecipeDataContext for SSR, AuthContext)
  hooks/         # Custom hooks
  styles/        # Shared CSS-module utilities (form fields, interactions, state boxes, text)
  assets/        # Images and static files
docs/
  prds/          # Product requirement documents
tests/
  setup.ts       # Vitest setup
```

## Pages

- `/` — Home page with hero, CV download, and apps CTA
- `/apps` — Showcase of interactive experiments and side projects, linking out to `pokedex.akli.dev`, `sandbox.akli.dev`, and `storybook.akli.dev` (each deployed and hosted separately)
- `/blog` — Technical blog with tag filtering
- `/blog/:slug` — Individual blog posts (MDX with code blocks, callouts, file trees)
- `/recipes` — Recipe listing with search and tag filtering
- `/recipes/:slug` — Recipe detail with SSR for SEO and Open Graph
- `/admin/login` — Cognito-backed login with new-password challenge
- `/admin/recipes` — Recipe management list (protected)
- `/admin/recipes/new` and `/admin/recipes/:id/edit` — Drafts-first recipe editor with autosave (protected)
- `/admin/recipes/:slug/preview` — Recipe preview (protected)
- `/admin/users` — User management (protected)

Admin routes are code-split via `React.lazy` and gated by `ProtectedRoute`, which reads auth state from `AuthContext`.

## Design

Warm editorial "paper" aesthetic — soft radii, hairline borders, and self-hosted Geist + JetBrains Mono fonts. Dark mode is supported via a `data-theme` attribute on the document root and persisted to localStorage.

Design tokens (colors, spacing, typography, shadows, radii) are defined in `src/styles/tokens.css`; `docs/design/paper/` is the source-of-truth design reference for the paper redesign.

## Deployment

Hosted on AWS via Lambda Function URL + CloudFront. The SSR Lambda uses `renderToPipeableStream` with `awslambda.streamifyResponse` for streaming HTML responses. Suspense boundaries (blog post content via `React.lazy`) resolve on the server so crawlers see full content. S3 serves static assets with CloudFront failover on 5xx. Blog images in `public/blog/<post-slug>/` deploy with the other static assets and are served from `https://images.akli.dev/blog/<post-slug>/` via the `ImagesStack` CDN.

CI/CD runs via GitHub Actions on push to `main`, which builds the client and server bundles, syncs static assets to S3, deploys the server bundle to Lambda, and invalidates the CloudFront cache. Infrastructure is managed separately in the [akli-infrastructure](https://github.com/vandelay87/akli-infrastructure) repo.

A custom Vite plugin auto-generates `sitemap.xml` at build time from the page directory.
