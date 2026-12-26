import {
  Scale,
  Zap,
  Car,
  CloudIcon,
  Droplet,
  Gift,
  HeartPulse,
  Home,
  MessageSquare,
  Play,
  ShoppingCart,
  Soup,
  Tag,
  Wifi,
  Wrench,
  type LucideIcon,
} from "lucide-react";

/** Big group colors by index. Keep in sync with the backend range 0 to 5. */
export const GROUP_COLORS = ["#B45309", "#1D4ED8", "#DB2777", "#008573", "#7C3AED", "#475569"] as const;

export const UNGROUPED_COLOR = "#A8A29E";

export const groupColor = (index: number | null | undefined): string =>
  GROUP_COLORS[index ?? -1] ?? UNGROUPED_COLOR;

export const GROUP_ICON_KEYS = [
  "bowl", "cart", "car", "home", "bolt", "drop", "wifi",
  "wrench", "gift", "heart", "chat", "play", "cloud", "tag",
] as const;

export type GroupIconKey = (typeof GROUP_ICON_KEYS)[number];

const ICONS: Record<GroupIconKey, LucideIcon> = {
  bowl: Soup,
  cart: ShoppingCart,
  car: Car,
  home: Home,
  bolt: Zap,
  drop: Droplet,
  wifi: Wifi,
  wrench: Wrench,
  gift: Gift,
  heart: HeartPulse,
  chat: MessageSquare,
  play: Play,
  cloud: CloudIcon,
  tag: Tag,
};

export const groupIcon = (key: string | null | undefined): LucideIcon =>
  ICONS[key as GroupIconKey] ?? Tag;

/** Icon of the wallet adjustment rows. */
export const AdjustmentIcon = Scale;
