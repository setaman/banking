/**
 * Direct-label collision pass (DESIGN-SYSTEM §8.6): labels keep at least
 * `minGap` px between baselines; overlapping labels are pushed apart around
 * the mean of their wanted positions; a leader line is flagged when a label
 * ended up more than 3px from its mark.
 */

export interface CollisionItem {
  /** Wanted baseline / centre position (px) */
  readonly target: number;
}

export interface CollisionResult {
  /** Resolved position (px), same order as the input */
  readonly position: number;
  readonly target: number;
  /** True when |position - target| > 3px */
  readonly leader: boolean;
}

export interface CollisionBounds {
  readonly min: number;
  readonly max: number;
}

export const LEADER_THRESHOLD = 3;

export function resolveCollisions(
  items: readonly CollisionItem[],
  minGap = 14,
  bounds?: CollisionBounds
): CollisionResult[] {
  const order = items
    .map((item, index) => ({ index, target: item.target }))
    .sort((a, b) => a.target - b.target || a.index - b.index);

  // Pool clusters: each cluster holds consecutive labels spaced exactly minGap.
  interface Cluster {
    first: number; // index into `order`
    count: number;
    start: number; // position of the first label
  }
  const clusters: Cluster[] = [];
  const clusterStart = (first: number, count: number): number => {
    let sum = 0;
    for (let k = 0; k < count; k++) sum += order[first + k].target - k * minGap;
    return sum / count;
  };

  order.forEach((_, i) => {
    clusters.push({ first: i, count: 1, start: order[i].target });
    while (clusters.length > 1) {
      const b = clusters[clusters.length - 1];
      const a = clusters[clusters.length - 2];
      if (a.start + (a.count - 1) * minGap + minGap <= b.start) break;
      const merged = { first: a.first, count: a.count + b.count, start: 0 };
      merged.start = clusterStart(merged.first, merged.count);
      clusters.splice(clusters.length - 2, 2, merged);
    }
  });

  // Filled for every index by the cluster loop below.
  const pos: number[] = [];
  for (const c of clusters) {
    for (let k = 0; k < c.count; k++) pos[c.first + k] = c.start + k * minGap;
  }

  if (bounds) {
    const n = pos.length;
    // Pull back from the max edge first, then push off the min edge so the
    // min bound wins when the range is too tight for all labels.
    for (let i = n - 1; i >= 0; i--) {
      pos[i] = Math.min(pos[i], bounds.max - (n - 1 - i) * minGap);
    }
    for (let i = 0; i < n; i++) {
      pos[i] = Math.max(pos[i], bounds.min + i * minGap);
    }
  }

  // Filled for every item index by the loop below.
  const results: CollisionResult[] = [];
  order.forEach((o, i) => {
    results[o.index] = {
      position: pos[i],
      target: o.target,
      leader: Math.abs(pos[i] - o.target) > LEADER_THRESHOLD,
    };
  });
  return results;
}
