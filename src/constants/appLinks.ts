export type AppLinkName = 'PaperPlane' | 'Storybook' | 'Pokedex' | 'Sandbox'

/** Paper Plane/Pokedex/Sand-box/Storybook app hrefs shared by the Apps and Home pages. */
export const APP_LINKS: Record<AppLinkName, string> = {
  PaperPlane: 'https://plane.akli.dev',
  Pokedex: 'https://pokedex.akli.dev',
  Sandbox: 'https://sandbox.akli.dev',
  Storybook: 'https://storybook.akli.dev',
}
