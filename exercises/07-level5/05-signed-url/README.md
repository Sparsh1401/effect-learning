# L5·05 · Signed URL

🎯 Artifact URLs should expire and be tamper-evident.

🛠️ **Do:** include an expiry timestamp in the URL and verify both expiry and signature.

💯 **Stretch:** test verification before and after logical time advances.

## Hints

1. Sign `key:expiresAt` with a shared secret.
2. Keep `nowMs` explicit so tests do not rely on real time.
3. Reject expired URLs before returning the artifact key.
4. Reject URLs whose key or expiry was tampered with.

## 🏁 Gate

- [ ] Fresh signed URL verifies.
- [ ] Expired signed URL fails with `SignatureExpired`.
