# L5·03 · Tenant isolation

🎯 Tenant A must never read tenant B's deployment.

🛠️ **Do:** fetch by id, then enforce `deployment.orgId === callerOrgId` before returning.

💯 **Stretch:** treat `Forbidden` as an expected failure that HTTP can map to 403.

## Hints

1. Keep the repository unaware of the caller.
2. The use-case performs the authorization check after fetching.
3. Return `Forbidden` when the orgs differ.
4. Do not leak the other tenant's deployment in the error body.

## 🏁 Gate

- [ ] Same-org read succeeds.
- [ ] Cross-org read fails with `Forbidden`.
