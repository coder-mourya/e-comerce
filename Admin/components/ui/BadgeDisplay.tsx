"use client";

import React from "react";
import { Award } from "lucide-react";
import { cn } from "@/lib/utils";

type BadgeType = "BRONZE" | "SILVER" | "GOLD" | "PLATINUM";

interface BadgeDisplayProps {
  badge?: string | null;
  size?: number;
}

const badgeColorMap: Record<BadgeType, { fill: string; stroke: string; label: string }> = {
  BRONZE: { fill: "#f59e0b", stroke: "#d97706", label: "Bronze" },
  SILVER: { fill: "#9ca3af", stroke: "#4b5563", label: "Silver" },
  GOLD: { fill: "#facc15", stroke: "#ca8a04", label: "Gold" },
  PLATINUM: { fill: "#a5b4fc", stroke: "#4f46e5", label: "Platinum" },
};

export default function BadgeDisplay({ badge, size = 20 }: BadgeDisplayProps) {
  if (!badge) return null;

  const normalized = badge.toUpperCase() as BadgeType;
  const config = badgeColorMap[normalized];

  if (!config) {
    return <span className="text-xs font-semibold capitalize text-gray-600">{badge}</span>;
  }

  return (
    <div className="flex items-center gap-1.5 font-semibold text-xs" style={{ color: config.stroke }}>
      <Award size={size} fill={config.fill} stroke={config.stroke} className="shrink-0" />
      <span>{config.label}</span>
    </div>
  );
}

export const getBadgeStyle = (badge?: string) => {
  switch (badge?.toUpperCase()) {
    case "GOLD":
      return "bg-yellow-50 border-yellow-200 text-yellow-700";
    case "BRONZE":
      return "bg-amber-50 border-amber-200 text-amber-700";
    case "SILVER":
      return "bg-gray-50 border-gray-200 text-gray-700";
    case "PLATINUM":
      return "bg-indigo-50 border-indigo-200 text-indigo-700";
    default:
      return "bg-gray-50 border-gray-100 text-gray-600";
  }
};
