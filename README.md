# Save Them Now

A prototype map of missing-person cases in the United States, built by The Livingstone Solution LLC.

> **This is a demonstration, not a live service.** Every case in this repository is made up. If someone is missing, call 911 or your local police. For real cases, use [NamUs](https://namus.nij.ojp.gov), [NCMEC](https://www.missingkids.org) or the [FBI](https://www.fbi.gov/wanted/kidnap).

![The home page, with a globe and sample cases](docs/images/home.jpg)

## What it shows

- **Case map:** every case as a dot. Pick a state to zoom in, and the list follows.
- **Browse:** search and filters that live in the page address, so a view can be shared.
- **Case page:** what is known, the dates, the place, and who holds the case.
- **Case summaries:** the record in plain words, and a list of what it leaves out. Fixed rules build them, not AI.
- **Following:** cases and searches kept in the visitor's own browser.
- **Tip page:** helps someone write down what they saw and shows who to call. It does not send anything.

![The case map with filters and a list](docs/images/map.jpg)

## How it is built

| Part | Made with |
|---|---|
| Website | Next.js, React, TypeScript, Tailwind CSS |
| Globe and map | d3-geo, with map outlines served from this site |
| Data | The sample file `missing-persons.csv`, or Firebase Firestore when one is set up |
| Data cleaning | Python and TypeScript, early work |

Good places to start reading:

- `src/lib/cases/`: loading, filtering and summarising cases
- `src/components/map/`: the globe and the map
- `src/lib/missing-persons/canonical.ts`: turning different records into one shape
- [docs/truth-policy.md](docs/truth-policy.md): what we may state as a fact, and where each number came from

## What is checked

- `npm test` checks the dates, filters, summaries and sign-in links.
- `npm run truth:gate` checks that every public number has a source.

## What is not finished

- The collectors in `src/lib/data-sources` and `data_pipeline` are early work. They are not running, and we make no claim that they work against the live sources.
- Accounts, payments and alerts have code here but are switched off.
- `src/components/map/` and `src/components/visualization/` still hold screens from the first version that no page uses.

## Not connected to any agency

Save Them Now is not part of, approved by, or connected to NamUs, NCMEC, the FBI or any other agency.

## Licence

**View only.** You are welcome to read this code. You may not use it for business, reuse it, or use it in a way that harms us or the people it is about. See [LICENSE.md](LICENSE.md).
