/* global __dirname */
import * as fs from "node:fs";
import * as path from "node:path";
import { PassThrough } from "node:stream";

import { renderToPipeableStream } from "react-dom/server";
import { createStaticHandler, createStaticRouter, StaticRouterProvider } from "react-router-dom";

import { AuthProvider } from "./contexts/AuthContext";
import { RecipeDataContext } from "./contexts/RecipeDataContext";
import type { RecipeData } from "./contexts/RecipeDataContext";
import { ToastProvider } from "./contexts/ToastContext";
import { getMetaTags, escapeHtml } from "./meta";
import { routes } from "./routes";
import { injectRecipeDataScript } from "./ssrData";

// Read the client-built index.html (copied into dist/server/ by build:prod).
// Has hashed CSS/JS asset links. Falls back to minimal template for tests.
let template: string;
try {
  template = fs.readFileSync(path.resolve(__dirname, "index.html"), "utf-8");
} catch {
  template = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" href="/favicon.ico" sizes="any" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <!--ssr-head-->
  </head>
  <body>
    <div id="root"><!--ssr-outlet--></div>
  </body>
</html>`;
}

const splitTemplate = (html: string): [string, string] => {
  const [before, after] = html.split("<!--ssr-outlet-->");
  return [before, after];
};

const [templateBeforeOutlet, templateAfterOutlet] = splitTemplate(template);

const buildHeadHtml = (routePath: string, data?: RecipeData): string => {
  const meta = getMetaTags(routePath, data);
  const lines: string[] = [];

  lines.push(`<title>${escapeHtml(meta.title)}</title>`);
  lines.push(`<meta name="description" content="${escapeHtml(meta.description)}" />`);

  if (meta.robots) {
    lines.push(`<meta name="robots" content="${escapeHtml(meta.robots)}" />`);
  }

  lines.push(`<meta property="og:type" content="${escapeHtml(meta.og.type)}" />`);
  lines.push(`<meta property="og:url" content="${escapeHtml(meta.og.url)}" />`);
  lines.push(`<meta property="og:title" content="${escapeHtml(meta.og.title)}" />`);
  lines.push(`<meta property="og:description" content="${escapeHtml(meta.og.description)}" />`);

  if (meta.og.image) {
    lines.push(`<meta property="og:image" content="${escapeHtml(meta.og.image)}" />`);
  }

  lines.push(`<meta name="twitter:card" content="${escapeHtml(meta.twitter.card)}" />`);
  lines.push(`<meta name="twitter:title" content="${escapeHtml(meta.twitter.title)}" />`);
  lines.push(
    `<meta name="twitter:description" content="${escapeHtml(meta.twitter.description)}" />`,
  );

  if (meta.twitter.image) {
    lines.push(`<meta name="twitter:image" content="${escapeHtml(meta.twitter.image)}" />`);
  }

  lines.push(`<link rel="canonical" href="${escapeHtml(meta.canonical)}" />`);

  if (meta.preloadImage) {
    const { src, srcSet, sizes } = meta.preloadImage;
    lines.push(
      `<link rel="preload" as="image" href="${escapeHtml(src)}" imagesrcset="${escapeHtml(srcSet)}" imagesizes="${escapeHtml(sizes)}" fetchpriority="high" />`,
    );
  }

  const recipeDataScript = data ? injectRecipeDataScript(data) : "";
  if (recipeDataScript) {
    lines.push(recipeDataScript);
  }

  return lines.join("\n    ");
};

const handler = createStaticHandler(routes);

export const render = async (
  url: string,
  data?: RecipeData,
  htmlTemplate?: string,
): Promise<string> => {
  const request = new Request(`http://localhost${url}`);
  const context = await handler.query(request);

  if (context instanceof Response) {
    throw new Error(`Unexpected redirect response during SSR: ${context.status}`);
  }

  const router = createStaticRouter(handler.dataRoutes, context);
  const head = buildHeadHtml(url, data);
  const [beforeOutlet, afterOutlet] = htmlTemplate
    ? splitTemplate(htmlTemplate)
    : [templateBeforeOutlet, templateAfterOutlet];
  const beforeHtml = beforeOutlet.replace("<!--ssr-head-->", head);

  return new Promise<string>((resolve, reject) => {
    const { pipe } = renderToPipeableStream(
      <AuthProvider>
        <ToastProvider>
          {/* oxlint-disable-next-line react/jsx-no-constructed-context-values */}
          <RecipeDataContext.Provider value={data ?? {}}>
            <StaticRouterProvider router={router} context={context} />
          </RecipeDataContext.Provider>
        </ToastProvider>
      </AuthProvider>,
      {
        onAllReady() {
          const reactStream = new PassThrough({ encoding: "utf-8" });
          let reactHtml = "";

          reactStream.on("data", (chunk: string) => {
            reactHtml += chunk;
          });

          reactStream.on("end", () => {
            const fullHtml = beforeHtml + reactHtml + afterOutlet;
            resolve(fullHtml);
          });

          pipe(reactStream);
        },
        onShellError(error) {
          reject(error instanceof Error ? error : new Error(String(error)));
        },
        onError(error) {
          console.error("SSR stream error:", error);
        },
      },
    );
  });
};
