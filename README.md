# Save Them Now

A prototype map of missing-person cases in the United States, built by The Livingstone Solution LLC.

> **This is a demonstration, not a live service.** Every case in this repository is made up. If someone is missing, call 911 or your local police. For real cases, use [NamUs](https://namus.nij.ojp.gov), [NCMEC](https://www.missingkids.org) or the [FBI](https://www.fbi.gov/wanted/kidnap).

## What it shows

- Cases on a map of the United States, with search and filters
- Details for each case, and an analysis view
- Rules for what counts as a public fact and where each number came from: see [docs/truth-policy.md](docs/truth-policy.md)
- Early work on collecting and cleaning records from different public sources

## How it is built

| Part | Made with |
|---|---|
| Website | Next.js, React, TypeScript, Tailwind CSS |
| Map | Leaflet |
| Data | Firebase Firestore, or the sample file `missing-persons.csv` when no database is set up |
| Data cleaning | Python |

## What is not finished

- The collectors in `src/lib/data-sources` and `data_pipeline` are early work. They are not running, and we make no claim that they work against the live sources.
- There are no automated tests for the website yet.

## Not connected to any agency

Save Them Now is not part of, approved by, or connected to NamUs, NCMEC, the FBI or any other agency.

## Licence

**View only.** You are welcome to read this code. You may not use it for business, reuse it, or use it in a way that harms us or the people it is about. See [LICENSE.md](LICENSE.md).
