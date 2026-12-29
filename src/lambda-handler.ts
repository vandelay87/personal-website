import type { Writable } from "node:stream";

import type { RecipeData } from "./contexts/RecipeDataContext";
import { render } from "./entry-server";
import { getRecipeSlugForPath, isKnownRoute, normalisePath } from "./meta";
import { recipeSchema } from "./types/recipeSchemas";

export const handler = awslambda.streamifyResponse(
  async (event: Record<string, unknown>, responseStream: Writable, _context: unknown) => {
    let rawPath = typeof event.rawPath === "string" && event.rawPath ? event.rawPath : "/";
    // CloudFront defaultRootObject rewrites / to /index.html
    if (rawPath === "/index.html") rawPath = "/";
    const path = normalisePath(rawPath);
    let statusCode = isKnownRoute(path) ? 200 : 404;

    const recipeSlug = getRecipeSlugForPath(path);
    let recipeData: RecipeData | undefined;

    if (recipeSlug) {
      try {
        const response = await fetch(
          `https://api.akli.dev/recipes/${encodeURIComponent(recipeSlug)}`,
        );
        if (response.ok) {
          const parsed = recipeSchema.safeParse(await response.json());
          if (parsed.success) recipeData = { recipe: parsed.data };
          else console.error("Recipe response failed validation:", parsed.error);
        } else if (response.status === 404) {
          statusCode = 404;
        }
      } catch {
        // API unavailable — render loading state, client will retry
      }
    }

    try {
      const html = await render(path, recipeData);
      const httpStream = awslambda.HttpResponseStream.from(responseStream, {
        statusCode,
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": statusCode === 200 ? "public, max-age=60" : "no-cache",
        },
      });
      httpStream.write(html);
      httpStream.end();
    } catch (err) {
      console.error("SSR render failed:", err);
      const httpStream = awslambda.HttpResponseStream.from(responseStream, {
        statusCode: 500,
        headers: { "Content-Type": "text/html; charset=utf-8" },
      });
      httpStream.write("<!DOCTYPE html><html><body><h1>Internal Server Error</h1></body></html>");
      httpStream.end();
    }
  },
);
