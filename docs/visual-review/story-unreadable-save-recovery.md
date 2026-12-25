# Retry an unreadable story checkpoint in place

Draft #8 base: ef81deb10bee316175e42b54dcf8144e4a6bed40.

## What changed

An actual stored-byte difference and a failed storage read now produce different
results. A confirmed difference still preserves stored bytes and offers **Reload
saved progress**. If the key cannot be read, **Retry saving** keeps the current
session open and can write only when storage is readable and still matches the
bytes the session already observed. This includes the first comparison,
underlying persistence validation, the write boundary, and verification.
Only a verified successful write advances the baseline. A fresh read after a
failed verification must still match the previous baseline to authorize retry.

The canonical tower retries the last committed route/exchange envelope rather
than taking a fresh snapshot of an uncommitted move. An initially unreadable
checkpoint is not silently adopted. Invalid replacement still requires explicit
confirmation; any failed attempt discards that grant and cannot be retried by the
ordinary Retry saving control. Save formats, keys, rules and authored dialogue
are unchanged. The guard is sequential, not an atomic cross-tab transaction.

## Evidence

In the prior packaged menu, key-specific Chromium getItem failures in Wolves,
the forest tutorial and canonical tower offered **Reload saved progress**
despite unchanged stored bytes and a newer committed local passage or move.
The new Playwright scenarios exercise the actual shipped controls, including
retry while unavailable, successful recovery, unreadability at the tower write
boundary, a real differing checkpoint after reads resume, and invalid
replacement requiring fresh confirmation. Unit coverage also tests underlying
writer errors, failed readback and a changed value observed by validation.

- 256 targeted unit tests passed; TypeScript/release build passed.
- Local package and static mirror verified all 146 served-file hashes and
  retained all 112 artwork files unchanged. The mirror has 147 files including
  its routing page; the ZIP, launcher, manifest, receipts, source and ROM routes
  were not served from the mirror.
- Combined local ZIP SHA-256:
  0fffac21b1e7ab747eb5009b0cd3ff761c15c0b399ecd5e12fb091517ec86f2b.

The local combined build retained its integration overlays. The draft commit
was based on exact copies of the affected draft source files and contains no
integration-only overlays. No hosting, deployment, personal saves, Safari,
Firefox or physical devices were involved.
