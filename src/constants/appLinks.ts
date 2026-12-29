export type AppLinkName = "PaperPlane" | "Storybook" | "Pokedex" | "Sandbox";

/** App hrefs for the Apps page cards and the Home page's apps teaser. */
export const APP_LINKS: Record<AppLinkName, string> = {
  PaperPlane: "https://plane.akli.dev",
  Pokedex: "https://pokedex.akli.dev",
  Sandbox: "https://sandbox.akli.dev",
  Storybook: "https://storybook.akli.dev",
};
