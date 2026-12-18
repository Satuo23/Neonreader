# Neon Reader 9.1

## Follow a question

Open **Discover → Follow the rabbit** to explore in English or Turkish.
Choose a prediction or skip straight to the reveal. Read the evidence and follow any of three related questions. Go back a step to take
another turn. Tap **Rabbit hole** beside a saved article in **Read**, or
open **Discover → From your library → Explore all**. Search for a phrase
in a long article to start near the matching passage.

**Read** opens your library. Choose **Reading practice** there for timed
readings, short lessons, courses and your reading plan. **Remember** brings
together card reviews, the skill tree and progress. **Galaxy** is where you
can revisit saved insights and their sources. In the 8.4 guide below,
Library is now under Read and the daily Collision pair is in Discover.

## What stays on this device

Rabbit Holes looks for shared words in the active language. You can explore
saved articles, highlights, notes, bookmarks, concept cards, insights and
vocabulary. For links without article text, the reader uses the saved title.
It never opens the URL to make a suggestion. Import or paste the full text
if you want to explore the article. For an account-only item, choose **Save offline & explore**
to keep a local copy first. Drafts stay outside the picker.

The suggestions use local text matches. Shared wording can mean different
things in different sources. Open the passage to decide whether it fits.
Rabbit Holes works offline after installation and does not call an AI service.

The browser keeps the latest trail in each language using references and
positions for up to 40 steps. A true story also records whether the reveal is open. Predictions stay out of storage. These trails stay out of backup and sync.
Choose **Continue trail** in Discover to resume. Clearing the trail
leaves the library and cards intact. To keep a discovery, choose **Save to
Galaxy**. Check the question and answer for personal information before
saving. Saved cards follow your existing backup and sync settings.

## Local checks for Rabbit Holes

Run these checks from the release root with the tools listed below.

```sh
node --test .github/ventraip/test_trail_sources.cjs .github/ventraip/test_story_data.cjs
python3 -B .github/ventraip/test_real_stories.py
python3 -B .github/ventraip/test_trails.py
```

# Neon Reader 8.4

## Pair material in Galaxy

Start at Galaxy → Pair my material, select an existing star → Pair this idea,
or choose Connect in Galaxy from Library, Search or Article study. In Today,
open Collision Engine → Pair my material. Choose a source for each slot.
A search inside a long article starts near the match. Check or edit each
excerpt before exploring a link. Another angle changes the question and
keeps a separate answer for each angle while you stay in the activity.

The picker reads saved material in the active language. It includes local
articles, link titles, highlights, notes, bookmarks, concept cards, insights
and vocabulary. You can also paste text or choose a Reader passage. Select
a note separately from its quote. Link-only items contribute their title.
The picker never fetches their URL. Drafts and the separate account shelf
are excluded. Save an account article to this device to include it.

Everyone can compare ideas offline. The daily selection of 24 bilingual
pairs remains available. AI uses the existing restricted 8.3 service.
Questions, hints and word overlap on the device are prompts for reflection.
Readers decide what connection is meaningful.

## Saving and revisiting

Save to Galaxy opens an editable insight. Review the question and answer,
then press Save idea. A single star enters the normal review queue. Gold
diamonds show the sources of the selected insight. Selecting a diamond
opens the source and other insights from it. A concept paired with another
concept links the new insight to both original stars. The original review
schedules stay unchanged.

With source links selected, a card carries up to two typed IDs in the v1
backup extension `origins`. Both articles can surface the same card in
Article study. Pasted text and Reader passages have no permanent references.
Source bodies are not duplicated in the new card. A saved question or answer
can still include words or a title from your selection. Review it before
saving, especially when sync is enabled.

If a source changes during editing, reopen it or switch off source links
to keep only the new insight. Missing sources leave the saved question and
answer intact. Older builds may omit the new fields during export and sync,
so use the updated reader and Chrome package together.

## Access and costs

Sign in with the existing account flow. The site owner opens Collision Engine →
New pair with AI → Manage paid access. Verify payment independently before
granting access to a registered email. Choose 30, 90 or 365 days, or revoke
access immediately. Each change replaces the previous expiry. No payment,
account registration or email is triggered by a grant.

The server verifies both session proofs on every request. The designated
owner must match both the private account ID and the keyed address on file.
Deleting that account requires a new owner binding. Paid grants use a separate
HMAC namespace in the existing expiry table and bind to an account's ID,
creation time and keyed address. Re-registration does not transfer access.
There are no client-side subscription privileges or public setup routes.

Daily attempts are limited to 10 per account and 100 across the site, with
a five-second gap per account. Counters reset at midnight UTC. The gateway
reserves an attempt before calling OpenAI. Cancelling locally cannot retract
text already sent or guarantee that an attempt will be refunded. Dollar spending depends on model usage within these limits. A project credit issue can prevent
AI generation even when the user has attempts remaining.

The server accepts two excerpts of up to 800 UTF-16 units each. Reviewing an
answer also sends the current question and the reader's answer. Readers
confirm these actions separately. The gateway sets `store: false`, has no
tools and does not save request or response text. The site privacy guide
covers provider retention. Do not put credentials or private hosting
configuration in this repository, downloads or the service worker.

## Local regressions

Run from the release root with PHP CLI and PDO SQLite, Python Playwright
with Chromium, and Node.js 20 or later. Set `CHROMIUM_PATH` if needed.

```sh
node --test .github/ventraip/test_origins.cjs
python3 -B .github/ventraip/test_personal.py
php .github/ventraip/test_collision.php
python3 -B .github/ventraip/test_collision.py
node .github/ventraip/test_story_cache.cjs
python3 -B .github/ventraip/test_originals.py
python3 -B .github/ventraip/test_publish.py
```

The tests use disposable fixtures, loopback and mocked responses. No live
API key, real member data or payment service is required.
