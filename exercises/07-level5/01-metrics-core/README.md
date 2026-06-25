# L5·01 · Metrics core

🎯 Record build counts and durations with core `Metric`.

🛠️ **Do:** increment `buildsTotal` and update `buildDuration` when a build is recorded.

💯 **Stretch:** assert metric snapshots rather than inspecting local variables.

## Hints

1. `Metric.counter(name)` models monotonic totals.
2. `Metric.histogram(name, MetricBoundaries.linear(...))` models durations.
3. `Metric.increment(metric)` updates a counter by one.
4. `Metric.value(metric)` reads the current snapshot state.

## 🏁 Gate

- [ ] One call increments the counter and records one duration sample.
