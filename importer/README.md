# Public article importer

The optional service handles public HTTPS pages that do not grant browser access to Neon Reader. It has no database, sign-in system or persistent cache. The static site and offline library keep their existing origin. Do not replace the static site with this service.

## Current deployment

The existing service is `neonreader-import` on the Free plan in Singapore. It uses manual deploys from main so frontend-only changes do not restart imports. Deploy backend updates to the existing service, including changes to the shared extractor. Verify the health route and an end-to-end import after each deploy. The static frontend still auto-deploys independently.

## Render setup for a new workspace

The root `render.yaml` declares one separate web service on the Free plan. It has no paid dependencies or secrets. Check the workspace's remaining included bandwidth and build allowance before enabling it. Free instances can take about a minute to wake up.

1. Create a Blueprint from this repository on the main branch. Confirm the resource list only contains the new Free web service. Keep the root directory at the repository root so the service can import the shared extractor.
2. Verify the assigned HTTPS hostname in the owning Render workspace, then verify `GET /health` and a successful article response from that hostname. Never guess a hostname or use a third-party relay.
3. Set the fixed `endpoint` in `article-import.js` to that verified origin plus `/v1/article`, change the cache version in `sw.js`, run the tests described in the root README and deploy. An empty endpoint keeps requests direct to publishers. Clear it and bump the cache version again to return to direct mode.

## Local verification

Run `npm ci --prefix importer --ignore-scripts` and `node importer/server.mjs` from the repository root. The server uses PORT, defaulting to 10000. Test the public endpoint locally with a public page you are allowed to read.

```sh
curl --fail http://127.0.0.1:10000/health
curl --fail http://127.0.0.1:10000/v1/article \
  -H 'Origin: https://neonreader.onrender.com' \
  -H 'Content-Type: application/json' \
  -d '{"url":"https://google.github.io/eng-practices/review/reviewer/standard.html"}'
```

Only the URL goes to the service. The response contains title, byline and body as plain strings. No application logs contain article URLs or text. Hosting infrastructure can still observe connection metadata. The client keeps the full URL on the device and removes known tracking keys and fragments before import. Never use private or signed links.

The service allows one browser origin. The process admits two simultaneous jobs and starts up to 20 per minute. During a burst, up to four additional jobs may wait in memory for up to 12 seconds. Disconnected waiters leave the queue. The server returns 429 with a readable Retry-After delay if the queue is full, the wait expires or the minute limit is reached. The client displays the suggested delay and leaves retry to the reader. There is no persistent queue.

The fetcher checks public DNS addresses on every hop, pins the connection address, validates TLS, accepts only HTTPS HTML on the default port and stops at four redirects, 2 MiB or 12 seconds. The parser has a separate 30-second worker timeout and runs without scripts or remote resources. Parsing is heuristic. Gated or unreliable pages return 422. No publisher cookies or account data are used.
