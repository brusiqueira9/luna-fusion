import React from "react";

interface IconProps {
  className?: string;
}

const baseProps = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

export const IconBulb: React.FC<IconProps> = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" className={className} {...baseProps}>
    <path d="M9 18h6" />
    <path d="M10 21h4" />
    <path d="M12 3a6 6 0 0 0-3.8 10.6c.7.6 1.3 1.4 1.5 2.4h4.6c.2-1 .8-1.8 1.5-2.4A6 6 0 0 0 12 3Z" />
  </svg>
);

export const IconDots: React.FC<IconProps> = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor">
    <circle cx="6" cy="12" r="1.6" />
    <circle cx="12" cy="12" r="1.6" />
    <circle cx="18" cy="12" r="1.6" />
  </svg>
);

export const IconFilm: React.FC<IconProps> = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" className={className} {...baseProps}>
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <path d="M7 5v14" />
    <path d="M17 5v14" />
    <path d="M3 9.5h4" />
    <path d="M3 14.5h4" />
    <path d="M17 9.5h4" />
    <path d="M17 14.5h4" />
  </svg>
);

export const IconSunset: React.FC<IconProps> = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" className={className} {...baseProps}>
    <path d="M12 4v3" />
    <path d="m5.6 8.6 2.1 2.1" />
    <path d="m18.4 8.6-2.1 2.1" />
    <path d="M3 16h18" />
    <path d="M7 16a5 5 0 0 1 10 0" />
    <path d="M6 20h12" />
  </svg>
);

export const IconBook: React.FC<IconProps> = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" className={className} {...baseProps}>
    <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H12v17H6.5A2.5 2.5 0 0 0 4 21.5Z" />
    <path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H12v17h5.5a2.5 2.5 0 0 1 2.5 1.5Z" />
  </svg>
);

export const IconMoon: React.FC<IconProps> = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" className={className} {...baseProps}>
    <path d="M20.4 14.8A8.5 8.5 0 0 1 9.2 3.6a8.5 8.5 0 1 0 11.2 11.2Z" />
  </svg>
);

export const IconPlay: React.FC<IconProps> = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" className={className} {...baseProps}>
    <polygon points="7 5 19 12 7 19 7 5" fill="currentColor" stroke="currentColor" />
  </svg>
);

export const IconPause: React.FC<IconProps> = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" className={className} {...baseProps}>
    <line x1="8.5" y1="5.5" x2="8.5" y2="18.5" />
    <line x1="15.5" y1="5.5" x2="15.5" y2="18.5" />
  </svg>
);

export const IconPrev: React.FC<IconProps> = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" className={className} {...baseProps}>
    <line x1="6" y1="6" x2="6" y2="18" />
    <polygon points="18 6 9 12 18 18 18 6" />
  </svg>
);

export const IconNext: React.FC<IconProps> = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" className={className} {...baseProps}>
    <line x1="18" y1="6" x2="18" y2="18" />
    <polygon points="6 6 15 12 6 18 6 6" />
  </svg>
);

export const IconVolumeDown: React.FC<IconProps> = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" className={className} {...baseProps}>
    <polygon points="11 6 6 10 3 10 3 14 6 14 11 18 11 6" />
    <path d="M15.5 9.5a4 4 0 0 1 0 5" />
  </svg>
);

export const IconVolumeUp: React.FC<IconProps> = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" className={className} {...baseProps}>
    <polygon points="11 6 6 10 3 10 3 14 6 14 11 18 11 6" />
    <path d="M15.5 9.5a4 4 0 0 1 0 5" />
    <path d="M18.5 7a7.5 7.5 0 0 1 0 10" />
  </svg>
);

export const IconSearch: React.FC<IconProps> = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" className={className} {...baseProps}>
    <circle cx="11" cy="11" r="7" />
    <line x1="20" y1="20" x2="16.2" y2="16.2" />
  </svg>
);

export const IconMic: React.FC<IconProps> = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" className={className} {...baseProps}>
    <rect x="9" y="3" width="6" height="11" rx="3" />
    <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0" />
    <line x1="12" y1="18" x2="12" y2="21" />
    <line x1="9" y1="21" x2="15" y2="21" />
  </svg>
);

export const IconMicOff: React.FC<IconProps> = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" className={className} {...baseProps}>
    <path d="M9 5a3 3 0 0 1 6 0v5" />
    <path d="M15 14a3 3 0 0 1-5.8 1" />
    <path d="M5.5 11.5a6.5 6.5 0 0 0 10.6 5" />
    <line x1="12" y1="18" x2="12" y2="21" />
    <line x1="4" y1="4" x2="20" y2="20" />
  </svg>
);

export const IconMessage: React.FC<IconProps> = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" className={className} {...baseProps}>
    <path d="M5 18.5 3.5 21l3.2-.8A9 9 0 1 0 4 12.5c0 2.2.8 4.3 2 6Z" />
  </svg>
);

export const IconClose: React.FC<IconProps> = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" className={className} {...baseProps}>
    <line x1="6" y1="6" x2="18" y2="18" />
    <line x1="18" y1="6" x2="6" y2="18" />
  </svg>
);

export const IconSend: React.FC<IconProps> = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" className={className} {...baseProps}>
    <path d="M4 12 20 4l-4 16-4.5-5.5L4 12Z" />
    <path d="M20 4 11.5 14.5" />
  </svg>
);

export const IconDesktop: React.FC<IconProps> = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" className={className} {...baseProps}>
    <rect x="3" y="4" width="18" height="12" rx="2" />
    <line x1="8.5" y1="20" x2="15.5" y2="20" />
    <line x1="12" y1="16" x2="12" y2="20" />
  </svg>
);

export const IconServer: React.FC<IconProps> = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" className={className} {...baseProps}>
    <rect x="3" y="4" width="18" height="6.5" rx="1.5" />
    <rect x="3" y="13.5" width="18" height="6.5" rx="1.5" />
    <line x1="7" y1="7.25" x2="7.05" y2="7.25" />
    <line x1="7" y1="16.75" x2="7.05" y2="16.75" />
  </svg>
);

export const IconLayers: React.FC<IconProps> = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" className={className} {...baseProps}>
    <polygon points="12 3 3 8 12 13 21 8 12 3" />
    <polyline points="3 12.5 12 17.5 21 12.5" />
    <polyline points="3 17 12 22 21 17" />
  </svg>
);

export const IconCalendar: React.FC<IconProps> = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" className={className} {...baseProps}>
    <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
    <line x1="8" y1="3" x2="8" y2="7" />
    <line x1="16" y1="3" x2="16" y2="7" />
    <line x1="3.5" y1="10" x2="20.5" y2="10" />
  </svg>
);

export const IconMemory: React.FC<IconProps> = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" className={className} {...baseProps}>
    <circle cx="12" cy="12" r="8.5" />
    <circle cx="12" cy="12" r="3.2" />
    <line x1="12" y1="3.5" x2="12" y2="6.2" />
    <line x1="12" y1="17.8" x2="12" y2="20.5" />
    <line x1="3.5" y1="12" x2="6.2" y2="12" />
    <line x1="17.8" y1="12" x2="20.5" y2="12" />
  </svg>
);

export const IconActivity: React.FC<IconProps> = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" className={className} {...baseProps}>
    <polyline points="3 12 7 12 10 5 14 19 17 12 21 12" />
  </svg>
);

export const IconPower: React.FC<IconProps> = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" className={className} {...baseProps}>
    <path d="M12 3.5v8" />
    <path d="M17.5 6.8a7.8 7.8 0 1 1-11 0" />
  </svg>
);

export const IconSunCloud: React.FC<IconProps> = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" className={className} {...baseProps}>
    <path d="M12 4V2.5" />
    <path d="m6.4 6.4-1.1-1.1" />
    <path d="m17.6 6.4 1.1-1.1" />
    <path d="M8.5 11.2a3.8 3.8 0 0 1 7.1-1.6" />
    <path d="M7.5 19h9.2a3.8 3.8 0 0 0 .5-7.6A5.2 5.2 0 0 0 7.1 12.6 3.2 3.2 0 0 0 7.5 19Z" />
  </svg>
);

export const IconRain: React.FC<IconProps> = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" className={className} {...baseProps}>
    <path d="M7 15h10a3.8 3.8 0 0 0 .5-7.6A5.3 5.3 0 0 0 7.2 8.7 3.2 3.2 0 0 0 7 15Z" />
    <line x1="8.5" y1="18" x2="7.5" y2="21" />
    <line x1="12.5" y1="18" x2="11.5" y2="21" />
    <line x1="16.5" y1="18" x2="15.5" y2="21" />
  </svg>
);

export const IconSun: React.FC<IconProps> = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" className={className} {...baseProps}>
    <circle cx="12" cy="12" r="4.2" />
    <path d="M12 3v2" />
    <path d="M12 19v2" />
    <path d="M3 12h2" />
    <path d="M19 12h2" />
    <path d="m5.6 5.6 1.5 1.5" />
    <path d="m16.9 16.9 1.5 1.5" />
    <path d="m18.4 5.6-1.5 1.5" />
    <path d="m7.1 16.9-1.5 1.5" />
  </svg>
);

export const IconCheck: React.FC<IconProps> = ({ className = "w-4 h-4" }) => (
  <svg viewBox="0 0 24 24" className={className} {...baseProps}>
    <polyline points="5 12.5 9.8 17.2 19 7" />
  </svg>
);

export const IconChevronRight: React.FC<IconProps> = ({ className = "w-4 h-4" }) => (
  <svg viewBox="0 0 24 24" className={className} {...baseProps}>
    <polyline points="9 6 15 12 9 18" />
  </svg>
);

export const IconPlus: React.FC<IconProps> = ({ className = "w-4 h-4" }) => (
  <svg viewBox="0 0 24 24" className={className} {...baseProps}>
    <line x1="12" y1="5" x2="12" y2="19" />
    <line x1="5" y1="12" x2="19" y2="12" />
  </svg>
);

export const IconRefresh: React.FC<IconProps> = ({ className = "w-4 h-4" }) => (
  <svg viewBox="0 0 24 24" className={className} {...baseProps}>
    <path d="M20 11a8 8 0 1 0 2 5.3" />
    <polyline points="20 4 20 11 13 11" />
  </svg>
);

export const IconTv: React.FC<IconProps> = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" className={className} {...baseProps}>
    <rect x="3" y="5" width="18" height="12" rx="2" />
    <line x1="9" y1="20" x2="15" y2="20" />
  </svg>
);

export const IconTrash: React.FC<IconProps> = ({ className = "w-4 h-4" }) => (
  <svg viewBox="0 0 24 24" className={className} {...baseProps}>
    <path d="M4 7h16" />
    <path d="M9 7V4.5h6V7" />
    <path d="M6.5 7 7.5 20h9l1-13" />
  </svg>
);

export const IconStop: React.FC<IconProps> = ({ className = "w-4 h-4" }) => (
  <svg viewBox="0 0 24 24" className={className} {...baseProps}>
    <rect x="6.5" y="6.5" width="11" height="11" rx="1.8" fill="currentColor" stroke="currentColor" />
  </svg>
);

export const IconShield: React.FC<IconProps> = ({ className = "w-4 h-4" }) => (
  <svg viewBox="0 0 24 24" className={className} {...baseProps}>
    <path d="M12 3.5 5 6.5v5.5c0 4.3 3 7.9 7 9 4-1.1 7-4.7 7-9V6.5l-7-3Z" />
  </svg>
);

export function WeatherCodeIcon({ code, className = "w-5 h-5" }: { code: number; className?: string }) {
  if (code === 0) return <IconSun className={className} />;
  if (code >= 51) return <IconRain className={className} />;
  return <IconSunCloud className={className} />;
}
