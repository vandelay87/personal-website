import type { RecipeData } from "@contexts/RecipeDataContext";

declare global {
  interface Window {
    __RECIPE_DATA__?: RecipeData;
  }
}

const RECIPE_DATA_GLOBAL = "__RECIPE_DATA__";

export const injectRecipeDataScript = (data: RecipeData): string => {
  if (!data.recipe) return "";
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return `<script>window.${RECIPE_DATA_GLOBAL}=${json}</script>`;
};

export const readRecipeData = (): RecipeData => {
  if (typeof window === "undefined") return {};
  return window.__RECIPE_DATA__ ?? {};
};
