import { Effect, Metric, MetricBoundaries } from "effect";

export const buildsTotal = Metric.counter("l5_builds_total");
export const buildDuration = Metric.histogram(
  "l5_build_duration_ms",
  MetricBoundaries.linear({ start: 0, width: 100, count: 10 }),
);

export const recordBuild = (durationMs: number): Effect.Effect<void> =>
  // TODO: also increment buildsTotal.
  Metric.update(buildDuration, durationMs);
