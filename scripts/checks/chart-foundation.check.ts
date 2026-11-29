/**
 * W03 chart foundation check. Run: npx --yes tsx scripts/checks/chart-foundation.check.ts
 */
import assert from "node:assert/strict";

import { getCategoryColor, getPalette } from "../../src/lib/chart-theme";
import { resolveCollisions } from "../../src/lib/charts/label-collision";
import {
  balanceDomain,
  compactEuro,
  niceStep,
  thinLabels,
  zeroDomain,
} from "../../src/lib/charts/scales";

let n = 0;
function ok(name: string, fn: () => void): void {
  fn();
  n++;
  console.log(`ok - ${name}`);
}

// Prototype dashboard.html balance series
const total = [18808.14, 19780.2, 20604.87, 22074.56, 23101.22, 24198.06];
const tages = [12500, 12500, 12500, 12500, 12500, 12500];
const giro = [6308.14, 7280.2, 8104.87, 9574.56, 10601.22, 11698.06];
const all = [...total, ...tages, ...giro];

ok("palette", () => {
  assert.equal(getPalette(true).income, "#34D399");
  assert.equal(getPalette(false).income, "#047857");
  assert.equal(getPalette(true).chrome.grid, "#262838");
  assert.equal(getPalette(true).categories["1"], "#06B6D4");
  assert.equal(getCategoryColor("Rent", getPalette(true)), "#EF4444");
  assert.equal(getCategoryColor("Other", getPalette(false)), "#57534E");
});

ok("niceStep", () => {
  assert.equal(niceStep(17890, 4), 5000);
  assert.equal(niceStep(100, 4), 25);
  assert.equal(niceStep(7, 5), 2);
});

ok("balanceDomain prototype series -> 5k..25k", () => {
  const d = balanceDomain(all);
  assert.equal(d.lo, 5000);
  assert.equal(d.hi, 25000);
  assert.equal(d.step, 5000);
  assert.deepEqual([...d.ticks], [5000, 10000, 15000, 20000, 25000]);
  // total only would hide the account lines: domain must use all series
  assert.ok(balanceDomain(total).lo > 5000);
  // zero included when lowest balance is near zero / negative
  assert.equal(balanceDomain([3000, 24000]).lo, 0);
  assert.equal(balanceDomain([-1200, 3000]).lo < 0, true);
});

ok("zeroDomain / compactEuro", () => {
  const z = zeroDomain(4263.89, 0.06);
  assert.equal(z.lo, 0);
  assert.ok(z.hi >= 4263.89 * 1.06);
  assert.equal(zeroDomain(100, 0, -50).lo < 0, true);
  assert.equal(compactEuro(25000), "25k");
  assert.equal(compactEuro(2500), "2,5k");
  assert.equal(compactEuro(0), "0");
  assert.equal(compactEuro(800), "800");
});

ok(
  "resolveCollisions: Tagesgeld 12.500 / Girokonto 11.698 / Total 24.198",
  () => {
    const H = 260;
    const top = 10;
    const bottom = H - 24;
    const d = balanceDomain(all);
    const y = (v: number): number =>
      bottom - ((v - d.lo) / (d.hi - d.lo)) * (bottom - top);
    const items = [24198.06, 12500, 11698.06].map((v) => ({ target: y(v) }));
    assert.ok(Math.abs(items[1].target - items[2].target) < 14, "raw overlap");
    const r = resolveCollisions(items, 14, { min: top, max: bottom - 2 });
    const sorted = r.map((x) => x.position).sort((a, b) => a - b);
    for (let i = 1; i < sorted.length; i++) {
      assert.ok(sorted[i] - sorted[i - 1] >= 14 - 1e-9, `gap ${i}`);
    }
    // order preserved: Tagesgeld above Girokonto
    assert.ok(r[1].position < r[2].position);
    // pushed apart around the mean
    const meanBefore = (items[1].target + items[2].target) / 2;
    const meanAfter = (r[1].position + r[2].position) / 2;
    assert.ok(Math.abs(meanBefore - meanAfter) < 1e-9);
    // each moves ~2.5px (< 3px threshold): no leader line needed
    assert.ok(Math.abs(r[1].position - r[1].target) < 3);
    assert.equal(r[1].leader, false);
    assert.equal(r[2].leader, false);
    // a tight cluster of three does need leaders on the outer labels
    const c = resolveCollisions(
      [{ target: 100 }, { target: 102 }, { target: 104 }],
      14
    );
    assert.equal(c[0].leader, true);
    assert.equal(c[2].leader, true);
    assert.equal(c[1].leader, false);
    assert.equal(r[0].leader, false);
    // bounds respected
    assert.ok(r.every((x) => x.position >= top && x.position <= bottom - 2));
    // isolated label untouched
    assert.equal(resolveCollisions([{ target: 50 }], 14)[0].leader, false);
    // within 3px: no leader
    const near = resolveCollisions([{ target: 50 }, { target: 62 }], 14);
    assert.equal(near[1].position - near[0].position, 14);
    assert.equal(near[0].leader, false);
    assert.equal(near[1].leader, false);
  }
);

ok("thinLabels", () => {
  assert.deepEqual(thinLabels(6, 60, 40), [0, 1, 2, 3, 4, 5]);
  assert.deepEqual(thinLabels(12, 20, 40, true), [1, 3, 5, 7, 9, 11]);
  assert.deepEqual(thinLabels(12, 20, 40, false), [0, 2, 4, 6, 8, 10]);
  assert.ok(thinLabels(10, 10, 35, true).includes(9));
  assert.deepEqual(thinLabels(0, 10, 40), []);
});

console.log(`\n${n} checks passed`);
