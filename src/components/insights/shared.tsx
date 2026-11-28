"use client";

import type { CSSProperties } from "react";
import { motion } from "motion/react";
import { useTheme } from "next-themes";

import { Card } from "@/components/ui/card";

/** Animated card used by every insights card. */
export const MotionCard = motion.create(Card);

export interface ChartTheme {
  isDark: boolean;
  textColor: string;
  gridColor: string;
}

/** Theme-dependent axis/label colours shared by the insights charts. */
export function useChartTheme(): ChartTheme {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const textColor = isDark
    ? "rgba(241, 245, 249, 0.9)"
    : "rgba(30, 41, 59, 0.8)";
  const gridColor = isDark
    ? "rgba(255, 255, 255, 0.12)"
    : "rgba(0, 0, 0, 0.12)";
  return { isDark, textColor, gridColor };
}

export interface TooltipColors {
  backgroundColor: string;
  borderColor: string;
  textColor: string;
}

/** Theme-dependent ECharts tooltip surface colours. */
export function getTooltipColors(isDark: boolean): TooltipColors {
  return {
    backgroundColor: isDark
      ? "rgba(30, 41, 59, 0.95)"
      : "rgba(255, 255, 255, 0.95)",
    borderColor: isDark ? "rgba(255, 255, 255, 0.15)" : "rgba(0, 0, 0, 0.1)",
    textColor: isDark ? "rgba(241, 245, 249, 1)" : "rgba(30, 41, 59, 1)",
  };
}

/**
 * Inline style for the tinted oklch badges. `baseColor` is an
 * "L C H" string (e.g. "0.7 0.18 150").
 */
export function getOklchBadgeStyle(
  baseColor: string,
  isDark: boolean
): CSSProperties {
  const chromaHue = baseColor.split(" ").slice(1).join(" ");
  return {
    backgroundColor: `oklch(${baseColor} / 0.15)`,
    color: isDark ? `oklch(0.9 ${chromaHue})` : `oklch(0.4 ${chromaHue})`,
    borderColor: `oklch(${baseColor} / 0.3)`,
  };
}
