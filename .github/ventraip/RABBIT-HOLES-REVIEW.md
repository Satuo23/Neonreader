# Rabbit Holes 9.4 review

Built on the verified 9.3 release at `9b09f2f978be19a98b2c3a529ae1f9cc1edeff31`.
This is a review branch. Production remains on 9.3 pending approval.

## What to try

1. In Discover, open Hidden patterns. Reveal the connection between the
   bookshop and the road crew. Expand the limit and try Find in my articles.
   An empty result offers a manual search. Swiping and arrow buttons work.
2. Save one article containing “Teaching to the test” and a second with
   “metric gaming”. Open a Rabbit Hole from either. Inspect both sources,
   try the paired example, then edit the hypothesis before saving to Galaxy.
3. Compare “Urban tree cover increased during the wet season.” with “Urban
   tree cover decreased during the drought.” in different articles. Follow
   the second passage and return to the first. Try deleting the other source
   while the card editor is open. A stale source should block attached saves.
4. Pick a path in a story. Compare both consequences and keep or switch your
   choice. Open Across investigations and follow the suggested chapter.
   Back should recover the chosen outcome. Reload offline and resume.

## Scope

Only help.js, sw.js, trail.css, trail.js, trail-sources.js and trail-stories.js
change in the public site manifest. No account, import, backup, review scheduling
or storage schema changes are required. The service worker has a new cache name.
The release tools verify the 9.3 starting files and retain their rollback checks.

Suggestions are local wording matches in English or Turkish. A link with only
a title cannot provide evidence. The tool cannot verify factual contradictions.
See [STORIES.md](STORIES.md) for scope and limits.

## Verify locally
Run these checks from the repository root with Node, Python, Playwright and Chromium installed.
```sh
sha256sum -c --quiet .github/ventraip/site.sha256
node --test .github/ventraip/test_*.cjs
python -B .github/ventraip/test_publish.py
python -B .github/ventraip/test_originals.py
CHROMIUM_PATH=/path/to/chromium python -B .github/ventraip/test_trails.py
CHROMIUM_PATH=/path/to/chromium python -B .github/ventraip/test_invisible.py
CHROMIUM_PATH=/path/to/chromium python -B .github/ventraip/test_real_stories.py
CHROMIUM_PATH=/path/to/chromium python -B .github/ventraip/test_connections.py
```
The Python publishing tests use mocked services and do not install a release.
