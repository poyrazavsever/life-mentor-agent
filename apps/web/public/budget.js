/** Show real minutes even when they exceed capacity. Only the visual bar is capped. */
export function budgetMetrics(week) {
  const capacity = week.availableMinutes;
  return ["availableMinutes", "bufferMinutes", "plannedMinutes", "actualMinutes", "remainingMinutes"].map(key => {
    const minutes = week[key] ?? null;
    const percent = capacity > 0 && minutes !== null ? Math.min(100, Math.max(0, 100 * minutes / capacity)) : null;
    return { key, minutes, width: percent === null ? null : percent + "%" };
  });
}
