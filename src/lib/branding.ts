export const DEFAULT_LOGO = '/logo.png';
export const CHRISTMAS_LOGO = '/logo-christmas.png';

/**
 * True during December in the school's timezone (Africa/Lagos, Nigeria).
 * Shared by SSR and browser code so hydration stays consistent.
 */
export function isChristmasSeason(date: Date = new Date()): boolean {
  try {
    const month = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Africa/Lagos',
      month: 'numeric',
    }).format(date);
    return month === '12';
  } catch {
    return date.getMonth() === 11;
  }
}

/**
 * Website logo: the Christmas logo replaces branding every December. Outside
 * December the custom admin logo (or default) is used. Preview/edit mode keeps
 * the real custom logo so site editors still see what they are changing.
 */
export function siteLogoSrc(
  customLogo?: string | null,
  options: { preview?: boolean; date?: Date } = {},
): string {
  if (options.preview) return customLogo || DEFAULT_LOGO;
  if (isChristmasSeason(options.date)) return CHRISTMAS_LOGO;
  return customLogo || DEFAULT_LOGO;
}

export function faviconHref(date: Date = new Date()): string {
  return isChristmasSeason(date) ? CHRISTMAS_LOGO : DEFAULT_LOGO;
}
