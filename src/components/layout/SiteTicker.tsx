import { useQuery } from '@tanstack/react-query';
import { apiGetPublic } from '@/lib/api';

export interface SiteTickerConfig {
  enabled: boolean;
  messages: string[];
  speedSeconds: number;
  textColor: string;
  backgroundColor: string;
  accentColor: string;
  fontSize: number;
  direction: 'left' | 'right';
  separator: string;
  pauseOnHover: boolean;
  label: string;
}

export const DEFAULT_SITE_TICKER: SiteTickerConfig = {
  enabled: false,
  messages: [
    'Welcome to Learnwithuncletee — academic excellence, strong character and a supportive community.',
  ],
  speedSeconds: 32,
  textColor: '#ffffff',
  backgroundColor: '#04402a',
  accentColor: '#c7f06b',
  fontSize: 15,
  direction: 'left',
  separator: '•',
  pauseOnHover: true,
  label: 'NEWS',
};

const TICKER_CSS = `
@keyframes lwu-ticker-scroll {
  from { transform: translateX(0); }
  to { transform: translateX(-50%); }
}
.lwu-ticker-wrap:hover .lwu-ticker-track[data-pause="true"] {
  animation-play-state: paused;
}
@media (prefers-reduced-motion: reduce) {
  .lwu-ticker-track { animation: none !important; transform: none !important; }
}
`;

export const SiteTickerPreview = ({
  config,
  className = '',
}: {
  config: SiteTickerConfig;
  className?: string;
}) => {
  const messages = (config.messages ?? [])
    .map((message) => String(message ?? '').trim())
    .filter(Boolean);
  if (!messages.length) return null;
  const speed = Math.max(5, Number(config.speedSeconds) || DEFAULT_SITE_TICKER.speedSeconds);
  const fontSize = Math.max(11, Math.min(30, Number(config.fontSize) || 15));
  const repeat = Math.max(1, Math.ceil(8 / messages.length));
  const sequence = Array.from({ length: repeat }).flatMap(() => messages);
  const track = [...sequence, ...sequence];

  return (
    <div
      className={`lwu-ticker-wrap w-full overflow-hidden ${className}`}
      style={{
        backgroundColor: config.backgroundColor || DEFAULT_SITE_TICKER.backgroundColor,
        color: config.textColor || DEFAULT_SITE_TICKER.textColor,
        fontSize,
      }}
      role="region"
      aria-label="School news ticker"
    >
      <style>{TICKER_CSS}</style>
      <div className="flex items-stretch">
        {config.label?.trim() && (
          <span
            className="flex shrink-0 items-center px-3 py-2 text-[10px] font-extrabold uppercase tracking-[.16em] sm:px-4"
            style={{
              backgroundColor: config.accentColor || DEFAULT_SITE_TICKER.accentColor,
              color: config.backgroundColor || '#04402a',
            }}
          >
            {config.label.trim()}
          </span>
        )}
        <div className="relative min-w-0 flex-1 overflow-hidden">
          <div
            className="lwu-ticker-track flex w-max items-center whitespace-nowrap py-2 font-semibold leading-none"
            data-pause={config.pauseOnHover ? 'true' : 'false'}
            style={{
              animationName: 'lwu-ticker-scroll',
              animationDuration: `${speed}s`,
              animationTimingFunction: 'linear',
              animationIterationCount: 'infinite',
              animationDirection: config.direction === 'right' ? 'reverse' : 'normal',
              willChange: 'transform',
            }}
          >
            {track.map((message, index) => (
              <span key={`${index}-${message}`} className="inline-flex items-center">
                <span>{message}</span>
                <span
                  className="mx-5 font-extrabold"
                  style={{ color: config.accentColor || DEFAULT_SITE_TICKER.accentColor }}
                  aria-hidden="true"
                >
                  {config.separator || DEFAULT_SITE_TICKER.separator}
                </span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

/** Public website ticker fetched from /api/site-content/ticker. */
export const SiteTicker = () => {
  const ticker = useQuery({
    queryKey: ['site-ticker'],
    queryFn: async () => (await apiGetPublic<SiteTickerConfig>('/site-content/ticker')).data,
    staleTime: 30_000,
    refetchInterval: 60_000,
    retry: false,
  });
  const config = ticker.data;
  if (!config?.enabled || !Array.isArray(config.messages) || config.messages.length === 0) {
    return null;
  }
  return <SiteTickerPreview config={config} />;
};
