import { expect, it } from "vitest";
import { budgetMetrics } from "../public/budget.js";
import { archiveColumns } from "../public/library.js";

it("preserves every note in order through the last partial archive column", () => {
  const notes = Array.from({ length: 1000 }, (_, key) => ({ key }));
  const columns = archiveColumns(notes);
  expect(columns.flat()).toEqual(notes);
  expect(columns).toHaveLength(32);
  expect(columns.at(-1)).toHaveLength(8);
  expect(archiveColumns([])).toEqual([]);
});

it("uses one weekly scale without clipping actual times", () => {
  const metrics = budgetMetrics({ availableMinutes: 90, plannedMinutes: 45, actualMinutes: 115, remainingMinutes: 0 });
  expect(metrics.map(m => m.width)).toEqual(["100%", null, "50%", "100%", "0%"]);
  expect(metrics[3].minutes).toBe(115);
});

it("distinguishes missing availability from zero without drawing misleading bars", () => {
  for (const availableMinutes of [null, 0]) {
    const metrics = budgetMetrics({ availableMinutes, plannedMinutes: 45 });
    expect(metrics[0].minutes).toBe(availableMinutes);
    expect(metrics.every(m => m.width === null)).toBe(true);
  }
});
