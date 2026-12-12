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
