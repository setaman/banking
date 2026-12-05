"use client";

import { useEffect, useRef, useState } from "react";
import type { RefObject } from "react";

export interface MeasuredSize {
  readonly width: number;
  readonly height: number;
}

/**
 * Measures an element with ResizeObserver. Returns null until the first
 * non-empty measurement so callers never draw at a guessed size.
 */
export function useMeasuredSize<T extends HTMLElement>(): [
  RefObject<T | null>,
  MeasuredSize | null,
] {
  const ref = useRef<T | null>(null);
  const [size, setSize] = useState<MeasuredSize | null>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const update = (width: number, height: number): void => {
      const w = Math.round(width);
      const h = Math.round(height);
      if (w <= 0 || h <= 0) return;
      setSize((prev) =>
        prev && prev.width === w && prev.height === h
          ? prev
          : { width: w, height: h }
      );
    };
    const rect = node.getBoundingClientRect();
    update(rect.width, rect.height);
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) update(entry.contentRect.width, entry.contentRect.height);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return [ref, size];
}
