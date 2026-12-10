# Agent Profiles and Ailments Validation

## Automated checks

Run `npm test` to compile TypeScript and run the full Vitest suite. Keep all existing Hello Hono page, stylesheet, and HTTP checks passing.

| Task group | Required checks |
| --- | --- |
| Shared layout | The home page still renders. Navigation links and shared landmarks appear on the Phase 2 pages. The shared layout links the local Pico stylesheet before the project stylesheet, and both return HTTP 200 with a `text/css` content type. |
| SQLite | Fresh migrations succeed. Reapplying migrations and repeating seeds preserves row counts and relationships. Foreign keys reject orphaned links, and the composite key rejects duplicate associations. |
| Agent list and profiles | The list is sorted and shows the required fields. Profile links work. Profiles show the right agent and only their linked ailments, including zero and multiple ailments. Malformed and unknown IDs return HTTP 404. |
| Ailments catalog | Names and descriptions render in order. Profile links point to existing catalog entries. Shared ailments appear on each linked profile, and empty lists and catalogs display clear messages. |

Use disposable SQLite databases so tests do not modify local demo data.

## Functional and manual checks

1. On a fresh database, run the documented migration and seed commands. Repeat both and confirm the demo records and associations remain consistent.
2. Start the app. From Home, open Agents, choose a profile, and follow an ailment link to the corresponding catalog entry. Repeat with an agent who has no ailments and check the empty state. Confirm there are no unexpected server errors.
3. Test Chrome, Edge, and Firefox where available in the Windows environment. Check representative viewport widths of 320, 768, and 1440 CSS pixels for readable content, reachable navigation, and no page-wide horizontal scrolling.
4. Navigate by keyboard and confirm logical tab order, visible focus, working profile links, and working ailment links.
5. Keep Safari as a compatibility target. Record any unavailable browser check as pending and record browser versions and actual outcomes for checks that were performed.

## Merge criteria

- The TypeScript build and full Vitest suite pass.
- Fresh database migrations, repeatable seeding, and database consistency checks pass.
- The complete browsing flow and all available manual checks pass, with no Hello Hono regressions.
- Record automated results and manual results separately. Mark unavailable browser checks as pending and give the reason.

## Validation results

### Automated and functional

- `npm test` passed the TypeScript build and all nine Vitest tests.
- On a fresh file database, two migration runs and two seed runs produced three agents, two ailments, and three associations without duplicates.
- The compiled server returned HTTP 200 for the home page, the agent list, both visited profiles, the ailment catalog, and both stylesheets. HTML and CSS content types matched their responses.

### Browser checks

These checks used headless browsers with scripted navigation and keyboard input.

| Browser | Result |
| --- | --- |
| Chrome 158.0.8127.108 | Browsing flow, empty profile state, responsive layout, keyboard order, and visible focus passed at 320, 768, and 1440 px. |
| Edge 158.0.4370.61 | Rendered pages, links, and responsive layout passed at 320, 768, and 1440 px. Keyboard order and visible focus passed at 320 px. |
| Firefox | Pending. No Firefox installation was found in the Windows environment. |
| Safari | Pending. Safari was unavailable in the Windows environment. |

### Review fixes — 2026-12-10

- `npm test` rebuilt the app and passed all 22 tests across three Vitest files. Regression coverage verifies initial and repeat seeding, full rollback on agent or ailment ID collisions, the default database path for unset and blank overrides, page titles on successful and 404 responses, and English alphabetical ordering for Ann, Élodie, and Zoë.
- `npm run build`, `npm exec -- tsc --noEmit`, and `git diff --check` passed.
- Browser checks were not repeated for these fixes. The Chrome and Edge results above apply to the earlier implementation. Firefox and Safari remain pending.

### Final regression checks — 2026-12-10

- All 22 tests passed. The fallback database persisted seeded agents and their ailment links after closing and reopening for unset, empty, and whitespace-only overrides. Each case used an isolated temporary database and restored the environment afterward.
- The sorting regression passed for the agent roster, ailment catalog, and profile links. It checks accented names and ascending IDs for names that compare equal, with unordered SQLite scans reversed to exercise the tie-breaker.
- `npm run build`, `npm exec -- tsc --noEmit`, and `git diff --check` passed. `git check-ignore` confirmed local database files, build output, dependencies, `.mvp-cache/`, and local `.env` files are ignored. `.env.example`, migrations, and seed source remain trackable.
- Ready for manual browser validation. Browser checks were not rerun in this pass.
