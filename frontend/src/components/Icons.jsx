const svgProps = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
};

export const PlayIcon = ({ className = "h-5 w-5", filled = false }) => (
  <svg {...svgProps} fill={filled ? "currentColor" : "none"} className={className}>
    <polygon points="6 4 20 12 6 20 6 4" />
  </svg>
);

export const PauseIcon = ({ className = "h-5 w-5", filled = false }) => (
  <svg {...svgProps} fill={filled ? "currentColor" : "none"} className={className}>
    <rect x="6" y="4" width="4" height="16" rx="1" />
    <rect x="14" y="4" width="4" height="16" rx="1" />
  </svg>
);

export const ResetIcon = ({ className = "h-4 w-4" }) => (
  <svg {...svgProps} className={className}>
    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
    <path d="M3 3v5h5" />
  </svg>
);

export const SkipIcon = ({ className = "h-4 w-4" }) => (
  <svg {...svgProps} className={className}>
    <polygon points="5 4 15 12 5 20 5 4" />
    <line x1="19" y1="5" x2="19" y2="19" />
  </svg>
);

export const CheckIcon = ({ className = "h-3.5 w-3.5" }) => (
  <svg {...svgProps} strokeWidth={2.75} className={className}>
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

export const PlusIcon = ({ className = "h-4 w-4" }) => (
  <svg {...svgProps} className={className}>
    <line x1="12" y1="5" x2="12" y2="19" />
    <line x1="5" y1="12" x2="19" y2="12" />
  </svg>
);

export const TrashIcon = ({ className = "h-4 w-4" }) => (
  <svg {...svgProps} className={className}>
    <polyline points="3 6 5 6 21 6" />
    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
    <path d="M10 11v6M14 11v6" />
    <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
  </svg>
);

export const EditIcon = ({ className = "h-4 w-4" }) => (
  <svg {...svgProps} className={className}>
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
  </svg>
);

export const CloseIcon = ({ className = "h-4 w-4" }) => (
  <svg {...svgProps} className={className}>
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

export const SlidersIcon = ({ className = "h-4 w-4" }) => (
  <svg {...svgProps} className={className}>
    <line x1="4" y1="21" x2="4" y2="14" />
    <line x1="4" y1="10" x2="4" y2="3" />
    <line x1="12" y1="21" x2="12" y2="12" />
    <line x1="12" y1="8" x2="12" y2="3" />
    <line x1="20" y1="21" x2="20" y2="16" />
    <line x1="20" y1="12" x2="20" y2="3" />
    <line x1="1" y1="14" x2="7" y2="14" />
    <line x1="9" y1="8" x2="15" y2="8" />
    <line x1="17" y1="16" x2="23" y2="16" />
  </svg>
);

export const SunIcon = ({ className = "h-4 w-4" }) => (
  <svg {...svgProps} className={className}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
  </svg>
);

export const MoonIcon = ({ className = "h-4 w-4" }) => (
  <svg {...svgProps} className={className}>
    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
  </svg>
);

export const VolumeIcon = ({ className = "h-4 w-4" }) => (
  <svg {...svgProps} className={className}>
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
    <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
    <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
  </svg>
);

export const VolumeMuteIcon = ({ className = "h-4 w-4" }) => (
  <svg {...svgProps} className={className}>
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
    <line x1="23" y1="9" x2="17" y2="15" />
    <line x1="17" y1="9" x2="23" y2="15" />
  </svg>
);

export const MaximizeIcon = ({ className = "h-4 w-4" }) => (
  <svg {...svgProps} className={className}>
    <polyline points="15 3 21 3 21 9" />
    <polyline points="9 21 3 21 3 15" />
    <line x1="21" y1="3" x2="14" y2="10" />
    <line x1="3" y1="21" x2="10" y2="14" />
  </svg>
);

export const MinimizeIcon = ({ className = "h-4 w-4" }) => (
  <svg {...svgProps} className={className}>
    <polyline points="4 14 10 14 10 20" />
    <polyline points="20 10 14 10 14 4" />
    <line x1="14" y1="10" x2="21" y2="3" />
    <line x1="3" y1="21" x2="10" y2="14" />
  </svg>
);

export const FlameIcon = ({ className = "h-4 w-4" }) => (
  <svg {...svgProps} className={className}>
    <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
  </svg>
);

export const ClockIcon = ({ className = "h-4 w-4" }) => (
  <svg {...svgProps} className={className}>
    <circle cx="12" cy="12" r="9" />
    <polyline points="12 7 12 12 15.5 14" />
  </svg>
);

export const TargetIcon = ({ className = "h-4 w-4" }) => (
  <svg {...svgProps} className={className}>
    <circle cx="12" cy="12" r="9" />
    <circle cx="12" cy="12" r="5" />
    <circle cx="12" cy="12" r="1.5" fill="currentColor" />
  </svg>
);

export const KeyboardIcon = ({ className = "h-4 w-4" }) => (
  <svg {...svgProps} className={className}>
    <rect x="2" y="5" width="20" height="14" rx="2" />
    <path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8" />
  </svg>
);

export const WavesIcon = ({ className = "h-4 w-4" }) => (
  <svg {...svgProps} className={className}>
    <path d="M2 12c1.5-3 3.5-3 5 0s3.5 3 5 0 3.5-3 5 0 3.5 3 5 0" />
    <path d="M2 17c1.5-3 3.5-3 5 0s3.5 3 5 0 3.5-3 5 0 3.5 3 5 0" opacity="0.55" />
  </svg>
);

export const SparkleIcon = ({ className = "h-4 w-4" }) => (
  <svg {...svgProps} className={className}>
    <path d="M12 3l1.9 5.8a2 2 0 0 0 1.3 1.3L21 12l-5.8 1.9a2 2 0 0 0-1.3 1.3L12 21l-1.9-5.8a2 2 0 0 0-1.3-1.3L3 12l5.8-1.9a2 2 0 0 0 1.3-1.3L12 3z" />
  </svg>
);

export const MinusIcon = ({ className = "h-3.5 w-3.5" }) => (
  <svg {...svgProps} strokeWidth={2.5} className={className}>
    <line x1="5" y1="12" x2="19" y2="12" />
  </svg>
);

export const BrandMark = ({ className = "h-7 w-7" }) => (
  <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
    <rect width="32" height="32" rx="9.5" fill="currentColor" />
    <circle
      cx="16"
      cy="16"
      r="8.5"
      fill="none"
      stroke="white"
      strokeWidth="2.5"
      strokeDasharray="40 16"
      strokeLinecap="round"
      transform="rotate(-90 16 16)"
      opacity="0.95"
    />
    <path
      d="M12.5 16.5l2.3 2.3 4.7-5.1"
      fill="none"
      stroke="white"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const SaveCheckIcon = ({ className = "h-4 w-4" }) => (
  <svg {...svgProps} className={className}>
    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
    <polyline points="22 4 12 14.01 9 11.01" />
  </svg>
);

export const AlertIcon = ({ className = "h-4 w-4" }) => (
  <svg {...svgProps} className={className}>
    <circle cx="12" cy="12" r="10" />
    <line x1="12" y1="8" x2="12" y2="12" />
    <line x1="12" y1="16" x2="12.01" y2="16" />
  </svg>
);

export const ChevronDownIcon = ({ className = "h-4 w-4" }) => (
  <svg {...svgProps} className={className}>
    <polyline points="6 9 12 15 18 9" />
  </svg>
);
