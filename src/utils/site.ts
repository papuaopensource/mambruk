// Public address of Mambruk, from `site` in astro.config.mjs. Sign-in links
// use the request origin instead, so a preview sends links to itself.
export const SITE = new URL(import.meta.env.SITE)
export const HOST = SITE.host
