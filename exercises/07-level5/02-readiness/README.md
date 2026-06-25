# L5·02 · Readiness

🎯 `/readyz` should fail when a dependency is down.

🛠️ **Do:** read a dependency from context and fail with `DependencyDown` if `ping` is false.

💯 **Stretch:** test the same program against healthy and broken layers.

## Hints

1. Model the dependency as a `Context.Tag`.
2. The dependency contract exposes `ping: Effect<boolean>`.
3. `readyz` should return `"ready"` only after a successful ping.
4. Broken readiness is a typed error, not a defect.

## 🏁 Gate

- [ ] Healthy dependency succeeds.
- [ ] Broken dependency fails.
