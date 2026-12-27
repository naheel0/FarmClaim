"use client";

import type { IncidentType } from "@/lib/types";
import {
  AlertTriangle,
  Bug,
  CloudHail,
  CloudRain,
  Flame,
  Snowflake,
  Sun,
  Waves,
  Wind,
  type LucideIcon,
} from "lucide-react";

export const incidentIcons: Record<IncidentType, LucideIcon> = {
  Flood: Waves,
  Drought: Sun,
  HeavyRain: CloudRain,
  Hail: CloudHail,
  Frost: Snowflake,
  PestInfestation: Bug,
  Fire: Flame,
  Windstorm: Wind,
  Other: AlertTriangle,
};

export function IncidentIcon({
  type,
  className,
}: {
  type: IncidentType | string;
  className?: string;
}) {
  const Icon = incidentIcons[type as IncidentType] ?? AlertTriangle;
  return <Icon className={className} aria-hidden="true" />;
}
