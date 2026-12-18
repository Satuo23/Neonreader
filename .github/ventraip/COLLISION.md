# Neon Reader 8.3

## Reading

Today → Collision Engine opens one of 24 bilingual pairs. Topics and recent
readings influence the order on this device. Comparing answers needs no
connection. Make an insight card opens the existing editor. The question and
answer stay editable, and only Save idea adds the card to the learning deck.
The original article excerpts are excluded from the card.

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
php .github/ventraip/test_collision.php
python3 -B .github/ventraip/test_collision.py
node .github/ventraip/test_story_cache.cjs
python3 -B .github/ventraip/test_originals.py
python3 -B .github/ventraip/test_publish.py
```

The tests use disposable fixtures, loopback and mocked responses. No live
API key, real member data or payment service is required.
