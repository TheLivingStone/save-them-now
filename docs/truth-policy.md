# U.S. Truth Policy

This repo now separates public truth into three classes:

- `National headline statistics`
  Use federal official reports only, with an exact metric definition, scope, source URL, and publication date.
- `Case-level public feeds`
  Use verified federal, state, and trusted partner sources, but do not sum them into national totals unless the source methodology explicitly allows it.
- `Historical context`
  Historical context can remain in the product only when it is clearly labeled as historical and does not appear as current or live homepage truth.

## Canonical Public Data Rules

- Firestore `missing_persons` is the canonical public read model.
- `collected_records` and SQLite `missing_persons_enhanced` are staging or audit layers.
- Records missing core identity or provenance fields must not appear in `/api/missing-persons`.
- Public records must carry:
  `canonicalCaseId`, `sourceAuthority`, `sourceRecordId`, `sourceUrl`, `sourceType`, `sourceLastVerifiedAt`, `ingestedAt`, `dedupeKey`, `verificationStatus`, and `trustTier`.

## Repo-Local Truth Workflows

- `npm run truth:stats`
  Source Verifier Agent. Validates the truth stat registry and its source linkage.
- `npm run truth:scan`
  Claims Scanner Agent. Detects banned unsupported phrases on public-facing surfaces.
- `npm run truth:reconcile`
  Case Reconciliation Agent. Checks the fallback CSV and SQLite staging sample for blank names and duplicate case numbers.
- `npm run truth:freshness`
  Freshness Auditor Agent. Confirms the public-data path exposes provenance and freshness fields.
- `npm run truth:gate`
  Public Truth Gate. Runs the full set and should pass before public release.
