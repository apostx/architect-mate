import type { ReactNode } from "react";

/** Simple stroke icons. Generic shapes, not provider artwork. */
const PATHS: Record<string, ReactNode> = {
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" />
    </>
  ),
  api: (
    <path d="M8 4H6a2 2 0 0 0-2 2v4l-2 2 2 2v4a2 2 0 0 0 2 2h2M16 4h2a2 2 0 0 1 2 2v4l2 2-2 2v4a2 2 0 0 1-2 2h-2" />
  ),
  function: <path d="M6 4h3l7 16h3M12.5 12 7 20" />,
  database: (
    <>
      <ellipse cx="12" cy="6" rx="7" ry="3" />
      <path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3" />
    </>
  ),
  bucket: (
    <>
      <path d="M4 6h16l-2 14H6L4 6z" />
      <ellipse cx="12" cy="6" rx="8" ry="2.5" />
    </>
  ),
  server: (
    <>
      <rect x="4" y="4" width="16" height="7" rx="1.5" />
      <rect x="4" y="13" width="16" height="7" rx="1.5" />
      <path d="M8 7.5h.01M8 16.5h.01" />
    </>
  ),
  cdn: (
    <>
      <path d="M7 18h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 9.5 4.3 4.3 0 0 0 7 18z" />
      <path d="M9 14h6M12 11v6" />
    </>
  ),
  flag: <path d="M5 21V4M5 4h11l-2 4 2 4H5" />,
  cloud: <path d="M7 18h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 9.5 4.3 4.3 0 0 0 7 18z" />,
  box: <rect x="4" y="4" width="16" height="16" rx="3" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  undo: <path d="M9 14L4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3" />,
  redo: <path d="M15 14l5-5-5-5M20 9H9a5 5 0 0 0 0 10h3" />,
  cross: <path d="M6 6l12 12M18 6L6 18" />,
  question: (
    <>
      <path d="M9.2 9a3 3 0 1 1 4.3 2.7c-.9.4-1.5 1.2-1.5 2.2v.6" />
      <path d="M12 18h.01" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  frame: <rect x="3.5" y="5" width="17" height="14" rx="2" strokeDasharray="3 2" />,
  subnet: (
    <>
      <rect x="3.5" y="5" width="17" height="14" rx="2" />
      <rect x="7" y="9" width="10" height="6" rx="1" />
    </>
  ),
  gateway: <path d="M4 20V10l8-6 8 6v10M9 20v-6h6v6" />,
  route: (
    <>
      <circle cx="6" cy="18" r="2" />
      <circle cx="18" cy="6" r="2" />
      <path d="M8 18h5a3 3 0 0 0 0-6h-2a3 3 0 0 1 0-6h5" />
    </>
  ),
  shield: <path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3z" />,
  key: (
    <>
      <circle cx="8" cy="15" r="4" />
      <path d="M11 12l8-8M16 7l2 2M14 9l2 2" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
    </>
  ),
  domain: (
    <>
      <path d="M4 20V8l5-3v15M9 20V4l11 4v12M3 20h18" />
      <path d="M13 10h3M13 14h3" />
    </>
  ),
  stretch: <path d="M4 12h16M7 9l-3 3 3 3M17 9l3 3-3 3" />,
  balancer: (
    <>
      <circle cx="12" cy="5" r="2" />
      <circle cx="5" cy="19" r="2" />
      <circle cx="12" cy="19" r="2" />
      <circle cx="19" cy="19" r="2" />
      <path d="M12 7v10M12 11l-6 6M12 11l6 6" />
    </>
  ),
  servers: (
    <>
      <rect x="3" y="4" width="13" height="6" rx="1.5" />
      <rect x="8" y="14" width="13" height="6" rx="1.5" />
      <path d="M16 7h3v5M8 17H5v-5" />
    </>
  ),
  chevronUp: <path d="M6 15l6-6 6 6" />,
  chevronLeft: <path d="M15 6l-6 6 6 6" />,
  queue: (
    <>
      <rect x="3" y="6" width="18" height="12" rx="2.5" />
      <path d="M8 10v4M12 10v4M16 10v4" />
    </>
  ),
  topic: (
    <>
      <circle cx="12" cy="12" r="2" />
      <path d="M16.2 7.8a6 6 0 0 1 0 8.4M7.8 16.2a6 6 0 0 1 0-8.4M19 5a10 10 0 0 1 0 14M5 19a10 10 0 0 1 0-14" />
    </>
  ),
  chevronDown: <path d="M6 9l6 6 6-6" />,
  pin: (
    <>
      <path d="M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11z" />
      <circle cx="12" cy="10" r="2.2" />
    </>
  ),
  signpost: (
    <>
      <path d="M12 3v18M9 21h6" />
      <path d="M12 5h6l2.5 2.5L18 10h-6zM12 12H6l-2.5 2.5L6 17h6" />
    </>
  ),
  copy: (
    <>
      <rect x="8" y="8" width="12" height="12" rx="2" />
      <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
    </>
  ),
  folder: <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />,
  hub: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3v6M12 15v6M3 12h6M15 12h6" />
    </>
  ),
  history: (
    <>
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 3v5h5M12 7v5l3 2" />
    </>
  ),
  link: (
    <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
  ),
  plug: <path d="M9 7V3M15 7V3M7 7h10v4a5 5 0 0 1-10 0V7zM12 16v5" />,
  bolt: <path d="M13 3 5 14h6l-1 7 8-11h-6l1-7z" />,
};

export type IconName = keyof typeof PATHS;

const TYPE_ICONS: Record<string, IconName> = {
  "core.internet": "globe",
  "aws.api-gateway": "api",
  "aws.lambda": "function",
  "aws.dynamodb": "database",
  "aws.s3": "bucket",
  "aws.ec2": "server",
  "aws.cloudfront": "cdn",
  "aws.vpc": "frame",
  "aws.subnet": "subnet",
  "aws.internet-gateway": "gateway",
  "aws.nat-gateway": "gateway",
  "aws.route-table": "route",
  "aws.security-group": "shield",
  "aws.network-acl": "shield",
  "aws.alb": "balancer",
  "aws.autoscaling-group": "servers",
  "aws.ecs-service": "servers",
  "aws.rds": "database",
  "aws.kms-key": "key",
  "aws.cognito-user-pool": "user",
  "aws.sqs": "queue",
  "aws.sns": "topic",
  "aws.route53-record": "signpost",
  "aws.secret": "lock",
  "aws.elasticache": "bolt",
  "aws.efs": "folder",
  "aws.eventbridge": "hub",
  "aws.backup-plan": "history",
  "aws.interface-endpoint": "plug",
  "aws.vpc-peering": "link",
};

const CATEGORY_ICONS: Record<string, IconName> = {
  external: "globe",
  edge: "api",
  compute: "function",
  "data-store": "database",
  network: "frame",
  security: "key",
  messaging: "queue",
};

export function iconFor(type: string, category: string | undefined): IconName {
  return TYPE_ICONS[type] ?? (category ? CATEGORY_ICONS[category] : undefined) ?? "box";
}

export function Icon({
  name,
  size = 18,
  strokeWidth = 1.9,
}: {
  name: IconName;
  size?: number;
  strokeWidth?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {PATHS[name]}
    </svg>
  );
}

/** The icon of a component type in its category's colors. */
export function TypeIcon({
  type,
  category,
  size = 32,
}: {
  type: string;
  category: string | undefined;
  size?: number;
}) {
  return (
    <span
      className={`type-icon category-${category ?? "unknown"}`}
      style={{ width: size, height: size }}
    >
      <Icon name={iconFor(type, category)} size={Math.round(size * 0.56)} />
    </span>
  );
}
