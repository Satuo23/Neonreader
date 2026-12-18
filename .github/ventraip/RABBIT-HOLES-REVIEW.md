# Rabbit Holes — review revision 2
Base: ventraip-release at d1f187ee3e7d92a189c97edec39eb7a63019761a.
Continuation of the 9.3 review bundle (not the older main branch).

## Review
- The 20 bilingual authored chapters and their branching scenes replace the old question catalogue.
- Personal passages now expose a bilingual conceptual lens, concrete source clues, a bounded hypothesis, and ranked links to related passages.
- Later passages expose deep offsets rather than a summary of an unread article.
- Personal data is not sent anywhere by discovery. Title-only URLs cannot supply evidence; a finite local vocabulary cannot interpret every topic. Existing manual pairing and exact search remain available.
- Saving a hypothesis is explicit and editable; it uses the existing insight-card schema with at most two references. No migration or new account service.
- No deployment has been performed. This branch is for review only; do not run the installation or publishing workflows before approval.

## Verify locally
From the repository root:
```sh
sha256sum -c --quiet .github/ventraip/site.sha256
node --test .github/ventraip/test_*.cjs
python -B .github/ventraip/test_publish.py
python -B .github/ventraip/test_originals.py
CHROMIUM_PATH=/path/to/chromium python -B .github/ventraip/test_trails.py
CHROMIUM_PATH=/path/to/chromium python -B .github/ventraip/test_invisible.py
CHROMIUM_PATH=/path/to/chromium python -B .github/ventraip/test_real_stories.py
```
The Python publishing tests use mocked services and do not install a release.
