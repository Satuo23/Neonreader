# Neon Reader

A bilingual speed reading game with 22 English and 17 original Turkish passages across 15 domains per language. Run `python3 -m http.server 3000` and visit `http://localhost:3000/`. Deploy the repository root as a static site over HTTPS.

## Practice

- Classic measures your own pace. Flow highlights successive groups of words. Pulse displays groups of three. Adjust the pace before starting, and pause for text size and spacing controls.
- The first quiz in each language sets a baseline. Three consecutive perfect quizzes at the same level suggest a higher level. Two consecutive misses at one level suggest an easier reading. The five levels are editorial estimates.
- Progress shows Classic speed, quiz skills, self-rated card recall, ranks and a downloadable rolling seven-day report. Speed depends on difficulty and prior exposure. Older runs contribute where they have compatible data.
- In the library, paste a text for timed practice or revisit words rated Hard or Again. The app looks for another passage with the word and otherwise creates a short practice story from the card.
- Tap a word after a session to save the sentence with a flashcard. Online searches send the word to Free Dictionary for English or TDK for Turkish. A small built-in glossary works offline. Pronunciation uses device speech synthesis.

## Devices

Settings offers themes, installation, browser alerts while the site is open and a recurring calendar reminder. Installation and offline use require a first visit via HTTPS or localhost. Change the cache version in `sw.js` when publishing updates to cached files.

Desktop Chrome users can unzip `neon-reader-chrome.zip` and load the extracted folder through Developer mode at `chrome://extensions`. Right-click selected text to open the card editor. Rebuild the zip from the repository root with `(cd cards && zip -X ../neon-reader-chrome.zip manifest.json index.html worker.js words.js cards.css cards.js theme.css backup.js)`.

### Portable learning backups

From **Settings → Export or restore learning data** or **Cards → Transfer between devices**, export a learning backup. Keep the JSON private if it includes personal texts or flashcard notes. On the destination, select **Preview backup restore**, choose the file, review what will change, and confirm. The transfer itself needs no account, network request, or server.

- A backup includes English and Turkish reading sessions, comprehension scores and skill results, flashcards and schedules, review events, personal texts, and saved language, theme, typography and review-alert preferences. Progress, ranks and reports are recalculated from the restored history. Notification permission and the last-alert date stay on the original device.
- Restore merges rather than replaces. A newer edit or review wins for a matching card ID. Independently created cards with the same word stay separate. Reading and review events with stable IDs are imported once. Older events without IDs use exact matching and preserve repeated occurrences where possible. Restoring an old file can bring back previously deleted entries.
- You can keep your current preferences by unchecking the preference option. An unset preference in the backup does not replace the destination setting. The browser may still require notification permission before alerts can run.
- Legacy deck-only files still transfer between the extension, website and phones, and now show a restore preview. The extension keeps its own storage and accepts deck-only files. Backup files over 32 MiB are rejected, and actual storage capacity depends on the browser.

### Tests

Run `node --test tests/backup.test.js` for the backup codec and restore tests. For an end-to-end Chromium check, install Python Playwright and Chromium, then run `python tests/backup_browser.py` (set `CHROMIUM_PATH` if Chromium is not on your PATH).

### Optional Read Later accounts on Render

The Render site stays static. People can save URLs and pasted articles locally without an account. To enable private account sync:

1. Create a new [Supabase project](https://supabase.com/dashboard). Run [supabase/neon-reader.sql](supabase/neon-reader.sql) in its SQL Editor. Row-level security limits listing, adding and removing articles to their authenticated owner. Do not turn it off.
2. Enable email signups with email confirmation. In **Authentication → Email Templates**, set the Magic Link template to include the code variable `{{ .Token }}` instead of a sign-in URL. If the project uses a separate Confirm Signup template, use the same code variable there too. Configure [custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp) before opening signup to the public. Set the Site URL to `https://neonreader.onrender.com/`.
3. In `account-config.js`, set `url` to the HTTPS project URL and `key` to its **publishable** key (`sb_publishable_…`). Never paste the database password, a secret key, or a service-role credential into the site. Commit the configured file and deploy the static site normally.
4. Smoke-test with two email addresses you own. Save a URL and a pasted article on one account and confirm neither appears on the other. Check that sign-out hides the account shelf, local reading works offline, and a card made from pasted article text keeps its source link.

The cloud shelf is separate from local storage. Copy items to the account or keep an offline copy explicitly. Removing a cloud copy does not delete a local copy. Links open at the publisher and are not scraped. Reading progress, reviews and cards remain in local storage and still transfer via the learning backup. Account sessions are scoped to the current browser tab. Limit site content to trusted scripts because JavaScript on the same origin can access that session.

Run `node --test tests/*.test.js` for the offline backup and mocked account tests.
