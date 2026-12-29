# personal-website

Personal portfolio site for akli.dev. Built with React 19, TypeScript, Vite, and CSS Modules.

## Agent skills

### Issue tracker

Issues and specs are tracked in this repo's GitHub Issues via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default triage vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

### Legacy PRDs

`docs/prds/` holds specs written before the move to issue-based specs. They're no longer updated, but still record the rationale behind past features (SSR, the images CDN, the paper redesign, the `@akli-dev/ui` split, the admin and recipe flows). Read the relevant one before changing those areas.

## Stack

- React 19 + TypeScript
- React Router v7 (client-side routing)
- Vite 8
- CSS Modules
- Vitest + Testing Library
- Oxlint (`oxlint.config.ts`, extending the `base`, `typeAware`, `react` and `vitest` layers of `@akli-dev/oxlint-config`, so shared rule changes go in that package; type-aware rules run through `oxlint-tsgolint`, and every file lint covers is in `tsconfig.json`) + Oxfmt (`.oxfmtrc.json`, defaults plus `sortImports`; blog post MDX and the vendored design bundle are excluded). Scripts: `lint` (fails on warnings), `lint:fix`, `format`, `check:format`, `typecheck`. CI gates on `lint`, `check:format` and `typecheck` at zero errors and zero warnings.
- Package manager: pnpm (do not use npm or yarn)

## Conventions

- Components live in `src/components/<Name>/<Name>.tsx` with a barrel `index.ts`
- When classifying a new component: if it encodes UI style (spacing, color, typography, a generic interaction pattern), it belongs in `@akli-dev/ui`; if it encodes what personal-website specifically does (recipes, admin/auth flows), it stays in this repo. V1 split for reference: `Header`, `Footer`, `ThemeToggle`, `Button`, `Typography`, `Link`, `Input`, `Card`, `Callout`, `Grid`, `Image`, `Loading`, `List`/`ListItem`, `icons` moved to `@akli-dev/ui`; `RecipeCard`, `RecipeDetailView`, `AdminLayout`, `ProtectedRoute`, etc. stay here. See `docs/prds/akli-ui-component-classification.md` and the `akli-ui` repo's `akli-ui-package-and-storybook.md` PRD for full rationale.
- Pages live in `src/pages/<Name>/<Name>.tsx` with a barrel `index.ts`
- Each component/page has a co-located test file `<Name>.test.tsx`
- API responses are parsed at the fetch boundary with the `zod/mini` schemas in `src/types/` (`readJson` in `src/api/`, which also throws on a non-OK status), and the types are inferred from them. The schemas follow what the API really returns, so drafts may lack times, servings and a cover
- Use path aliases: `@api/`, `@components/`, `@contexts/`, `@hooks/`, `@pages/`, `@models/` (→ `src/types/`)
- Dark mode via `data-theme` attribute on the document root
- Warm "paper" design (soft radii, hairline borders, Geist/JetBrains Mono) per `docs/prds/paper-redesign.md` (source of truth `docs/design/paper/`) — `--radius-none` no longer exists; pick from the soft radius scale (`--radius-sm/md/lg/xl/2xl/full`) per `docs/design/paper/token-migration.md`. The paper redesign epic (`epic/paper-redesign`) is complete — the token layer (#218) and all component rebuilds have landed.
- Accessibility test bar: `vitest-axe` + Oxlint's `jsx-a11y` rules are the project's standard for a11y coverage. New components/pages that render meaningful content should follow the pattern already used across `Home`, `RecipeDetailView`, `RecipeList`, `Recipes`, `Blog`/`BlogPost`, `Apps`, and `Login`: `import { axe } from 'vitest-axe'` and `expect(await axe(container)).toHaveNoViolations()` on the key rendered states.
- Use const arrow functions, not function declarations — enforced by Oxlint (`func-style: expression`)
- Run `pnpm format` after changes: Oxfmt formats the code and sorts imports
- Before creating new UI elements, check `src/components/` for existing reusable components (Image, Typography, Button, Card, Link, Loading, etc.). Always prefer existing components over raw HTML tags.
- Site images (cards, hero) live in `src/assets/` — imported via Vite, get hashed filenames and responsive srcSet
- Blog post images live in `public/blog/<post-slug>/` — no Vite processing, served from `https://images.akli.dev/blog/<post-slug>/<file>-<size>.webp`. MDX posts reference them as `<PostImage stem="<file>" alt="…" />` (`src/components/PostImage`), which builds `src`/`srcSet` from the current post's slug (`-medium`/`-full` by default; `variants={['thumb', 'medium']}` for smaller images), and frontmatter `hero.stem` takes the same bare file stem. Add a source `.webp` and run `pnpm resize:blog-images` (`scripts/resize-blog-images.ts`) to replace it with `-thumb`/`-medium`/`-full` variants. The same script rewrites `src/types/blogImageDimensions.json` (each image's width/height, from its `-full` variant), and `blogImageSources` turns that into an `aspectRatio` so the image's space is reserved while it loads. Commit the JSON with the images: `src/pages/Blog/posts/postImages.test.ts` fails for any hero or `<PostImage>` without an entry, and `stem` must be a string literal so that test can read it.

## Greppable gates

- `pnpm check:descendant-selectors` (`scripts/check-descendant-selectors.ts`, runs in CI after Lint) — flags stale `.parent .child` CSS descendant-selector specificity workarounds. These were only ever needed to out-specificity a bare override className before the underlying variant's base rule moved into `@layer component-defaults` (an unlayered rule always beats a layered one, so the extra specificity buys nothing once that happens) — manually rediscovered and fixed across issues #263–#336. Two independent checks, both wired into this one script/gate:
  - The `variant`-prop pattern: JSX-aware, only flags a `.foo .Y` selector when the same JSX tag actually applies both `variant="X"` and `className={styles.Y}` and `X` is confirmed inside the layer, so it doesn't false-positive on coincidental class-name collisions (e.g. Callout's own `.label`) or on Link's default `tone` classes (deliberately unlayered, no `variant` prop passed).
    - Components are discovered automatically from two sources, merged into one candidate list (`discoverVariantComponents`): (1) any `src/components/**/*.module.css` with a real `@layer component-defaults` at-rule, JSX tag name derived from the file's basename — Button will be picked up this way automatically once it migrates into the layer; (2) `@akli-dev/ui`'s shipped `node_modules/@akli-dev/ui/dist/components/**/*.css` (scoped to that subpath specifically, not a bare `dist/**/*.css`, since `dist/styles/interactions.css` also contains a `@layer component-defaults` block but is a shared utility file, not a per-component one), since a component's local CSS module is deleted once it migrates out to the package (issue #413) — Typography and Link are found this way today.
    - The package's shipped CSS is compiled CSS-Modules output with build-hashed class names (e.g. `_heading1_q94bf_8`), so there's no way to recover the semantic name from the CSS text alone; instead, each component's sidecar `<Name>.module.js` (bundler-emitted alongside its CSS, e.g. `Typography.module.js`) is read and parsed — the literal semantic-name -> hashed-classname mapping the build step itself produced, not a heuristic reconstruction of the hash's shape (see `parsePackageModuleMap`). A semantic name is "layered" iff its mapped hashed classname(s) appear in the CSS's `@layer component-defaults` block — local `.module.css` parsing is untouched, since those files have no such hash or sidecar.
    - Known gap: Tag has a real layer (`.remove`) but no `variant` prop at all (`active`/`removable` booleans instead), so it's discovered as a candidate but never flagged — a Tag-specific check would need different logic entirely and isn't attempted here. Known asymmetry, confirmed in the package's current release: Input has a real shipped layer (`.field`) but no `variant` prop at all, so like Tag it's discovered but never flagged; Button has a `variant` prop but no shipped layer yet, so it isn't discovered as a candidate at all — both are expected, not bugs, until each component's own shape changes.
  - The `composes:`-based tie: a pure single-file CSS check (no JSX) for a consumer `.module.css` rule that `composes:` a variant from `src/styles/text.module.css` on a bare class, which also has a separate `.ancestor .thatClass` compound selector for the same class in the same file (the pre-#334 `Recipes.module.css` shape).

## Workflow

- When completing issues that involve CSS, styling, or visual changes, use the `frontend-design` skill for implementation.
- Always run `/simplify` after completing an issue, before opening the PR.

## Deployment

- Hosted on akli.dev via AWS S3 + CloudFront
- CI/CD via GitHub Actions on push to `main`
