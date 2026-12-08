/** Public site origin used for social link previews. */
export function siteOrigin() {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '');
  if (explicit) return explicit;
  const production = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (production) return `https://${production}`;
  const vercel = process.env.VERCEL_URL;
  if (vercel) return `https://${vercel}`;
  return 'http://localhost:3000';
}

export const SHARE_IMAGE = '/assets/img/oxford-spires-dusk-1600.webp';

export const SHARE_TITLE = 'Morgan Oxford Education';

export const SHARE_DESCRIPTION =
  'School and university options prepared for your family, with fees, programmes, and a counsellor you can message.';
