# Neon Reader 5.3 beta

Share `/welcome.html` for a first visit. Installed readers and shared articles enter through `/index.html`. Leave both account fields empty for a local beta. [Account setup](SETUP.md) is optional.

## Before release

From the repository root, run these checks with Node 24.15+ in the 24.x series, Python Playwright and Chromium.

```sh
node tests/beta-readiness.mjs
npm ci --prefix importer --ignore-scripts
node --test tests/*.test.js importer/test/*.test.mjs
for suite in tests/*_browser.py; do python "$suite" || exit 1; done
```

The first command runs offline. It checks the worker cache, page dependencies, install manifest, bundled extension and public account configuration. Use `--require-accounts` when offering sign-in. A configured project still needs separate verification of code delivery, account isolation, sync and sign-out.

To run the visitor and setup flow in a second browser engine, install Playwright WebKit and run `NEON_TEST_BROWSER=webkit python tests/onboarding_browser.py`. The test makes the local server return HTTP 503 after the service worker takes control. This checks that the offline copy supplies the pages. For a local database check, follow the instructions in [tests/db-isolation.cjs](tests/db-isolation.cjs).

Before inviting public testers, review the bilingual privacy notice and terms against the actual hosting and support arrangements. The feedback form creates a private text file or clipboard copy. Tell testers where to send it if you want to receive reports.

The static site deploys automatically from `main`. The [import service](importer/README.md) deploys separately. Once approved for release, change the cache name for each new shell, publish the reviewed build, then verify the site and a public import. Keep the previous working revision available.

## Test on real phones

- In Classic, change the page, ruler and margins. Test a double tap and a horizontal swipe. Resume after switching apps. Check that sound stops after leaving and that an installed voice without word events still highlights phrases.
- Open a course reading in both languages. Check the return position, untimed quiz and timed restart. Save an insight offline, inspect its image preview and cancel sharing.
- Finish a Discovery stage in each language. Check the case exercise, progress after reopening and weekly challenge. Confirm external references open only on request.
- Filter Galaxy by recent difficulty and undo a link. Try collection filters with saved links and articles. Check a monthly export and choose a time for optional due-card alerts. Test the calendar file for reminders while the app is closed.

- **Android Chrome** — Install, share a public article from Substack, cancel an import and retry it. Back should keep a draft recoverable. Check large text in Turkish.
- **iPhone Safari** — Add to Home Screen, open from the icon, switch languages and try a file import. Confirm the keyboard leaves Save and Close reachable.
- **Courses** — Try both languages offline. Finish a new lesson, reopen Today, export a full backup and check that the same next lesson appears after restore. Check the five long readings per language.
- **Audio** — In Classic, check Focus and Listen on a real device with local English and Turkish voices. Try a word, pause, change speed, switch sections and background the app. Confirm a listening quiz earns no XP or course credit. Without an installed voice the text should remain usable.
- **Progress** — Check vocabulary, first reads, recall, subject comparisons and weekly dates in each language. Review the PNG before sharing.
- **Both** — Wait for offline readiness, switch to airplane mode and reopen. Read, make an idea card, resume a draft and check progress after reopening. Restore a sample backup in a separate browser profile. Confirm a second restore adds no duplicates.

## Optional domain move

Browser storage belongs to the original site address. Keep that address available without an automatic redirect. Save drafts to Library, export the full learning backup there and keep it private. At the new HTTPS address, preview and restore, compare articles, notes, cards and history, then reinstall and test sharing. Keep the old copy available until readers have verified their transfers. Coordinate the importer's allowed origin and any account settings with the switch. The current importer accepts one origin at a time.
