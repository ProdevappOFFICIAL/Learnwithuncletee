import { ElearnLink as Link } from '@/elearning/host';
import { CHRISTMAS_LOGO, siteLogoSrc } from '@/lib/branding';
import { siteInfo } from '@/data/content';

/**
 * Brand lockup for the Elearning site and Elearn admin sidebar.
 * Mirrors the main landing Navbar: the Christmas logo renders with no border
 * and no rounded-full crop (object-contain), the regular logo keeps its
 * rounded border ring.
 */
export const ElearnBrand = ({
  to = '/elearning',
  tone = 'light',
  showName = true,
  size = 'md',
  className = '',
}: {
  to?: string;
  tone?: 'light' | 'dark';
  showName?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) => {
  const logoSrc = siteLogoSrc();
  const christmasLogo = logoSrc === CHRISTMAS_LOGO;
  const dimensions = size === 'lg' ? 'h-12 w-12' : size === 'sm' ? 'h-8 w-8' : 'h-9 w-9';
  const logoClass = christmasLogo
    ? `${dimensions} shrink-0 object-contain`
    : `${dimensions} shrink-0 rounded-full object-cover border ${
        tone === 'dark' ? 'border-white/20' : 'border-line'
      }`;

  return (
    <Link
      to={to}
      aria-label={`${siteInfo.name} home`}
      className={`flex min-w-0 items-center gap-2.5 ${className}`}
    >
      <img src={logoSrc} alt="" className={logoClass} />
      {showName && (
        <span
          className={`truncate font-display font-extrabold leading-tight ${
            tone === 'dark' ? 'text-white' : 'text-ink'
          } ${size === 'lg' ? 'text-base' : 'text-sm'}`}
        >
          {siteInfo.name}
        </span>
      )}
    </Link>
  );
};
