# Neon Reader

A bilingual speed reading game with 22 English and 17 original Turkish passages across 15 domains per language. Run `python3 -m http.server 3000` and visit `http://localhost:3000/`. Deploy the repository root as a static site over HTTPS.

## Learning from articles

- **Today** suggests a reading, resumes the latest unfinished article or brings up due reviews. Estimated minutes use up to five recent perfect Classic runs in the active language, with 200 WPM as the fallback. Quiz accuracy covers the current day and six preceding calendar days.
- **Library** saves links and pasted articles separately per language. Links open at the original publisher. Add text for offline reading. Search article text and notes, star favourites, filter by reading status, and resume unfinished text. Selecting **Finish reading** after resuming measures the remaining words and time only.
- In **Classic** mode, select a phrase or tap a section. Choose **Highlight**, **Bookmark** or **Idea card**. Use **Library → Highlights** to attach a note. Flow and Pulse keep a position in the text, and **Start over** returns to the beginning.
- **Idea cards** are available after any reading and from saved passages or highlights. Choose recognition, comprehension, inference, application or critical thinking, then answer in your own words. All 39 built-in readings have five individual writing prompts. Personal articles use editable templates. These are open questions that you rate yourself. The original two-question quiz keeps its separate score.
- **Study article** opens from the Library or a personal reading report. Add your own comprehension questions and key insights, then retrieve the answer before revealing it. This ungraded practice does not affect reading XP, quiz scores or scheduled reviews.
- The article workspace includes a reusable English or Turkish **AI question prompt**. Copy the template as-is or opt in to include the article text. Neon Reader never sends it to an AI service. If you run it elsewhere, verify the output against the reading and add the questions you want to keep.
- **Daily review** on Today opens due cards for the active language. An article's own due-review link limits the queue to that article. Key insights use the same spaced schedule, reveal-first self-rating and backup format as idea cards.
- **Galaxy** shows your saved ideas and the links you create. Select a star for its question, source, connections and review date. Up to seven appear at once, and the picker reaches every idea in the active language.
- **Cards** lets you select a language and card type independently of the interface. The first idea review is due in 24 hours. Try to answer before revealing the card. The optional recall draft is temporary. Subsequent reviews use the existing Again, Hard and Good schedule. **Progress** counts delayed self-ratings only after a gap of 24 hours or more since creation or the last review.

[Preview the knowledge galaxy with sample data](docs/Neon-Reader-Galaxy.png)

## Practice

- Classic measures your own pace. Flow highlights successive groups of words. Pulse displays groups of three. Adjust the pace before starting, and pause for text size and spacing controls.
- The first quiz in each language sets a baseline. Three consecutive perfect quizzes at the same level suggest a higher level. Two consecutive misses at one level suggest an easier reading. The five levels are editorial estimates.
- Progress shows Classic speed, quiz skills, self-rated card recall, ranks and a downloadable rolling seven-day report. Speed depends on difficulty and prior exposure. Older runs contribute where they have compatible data.
- In the library, paste a text for timed practice or revisit words rated Hard or Again. The app looks for another passage with the word and otherwise creates a short practice story from the card.
- Tap a word after a session to save the sentence with a flashcard. Online searches send the word to Free Dictionary for English or TDK for Turkish. A small built-in glossary works offline. Pronunciation uses device speech synthesis.

## Devices

Settings offers themes, installation, browser alerts while the site is open and a recurring calendar reminder. Installation and offline use require a first visit via HTTPS or localhost. Change the cache version in `sw.js` when publishing updates to cached files.

Desktop Chrome users can unzip `neon-reader-chrome.zip` and load the extracted folder through Developer mode at `chrome://extensions`. Right-click selected text to open the card editor. Rebuild the zip from the repository root with `(cd cards && zip -X ../neon-reader-chrome.zip manifest.json index.html worker.js words.js cards.css cards.js theme.css backup.js review.js)`.

### Portable learning backups

From **Settings → Export or restore learning data** or **Cards → Transfer between devices**, export a learning backup. Keep the JSON private if it includes personal texts or flashcard notes. On the destination, select **Preview backup restore**, choose the file, review what will change, and confirm. The transfer itself needs no account, network request, or server.

- A backup includes English and Turkish reading sessions, comprehension scores and skill results, flashcards and schedules, review events, idea cards and links, personal texts, highlights, notes, bookmarks, and saved language, theme, typography and review-alert preferences. Progress, ranks and reports are recalculated from the restored history. Notification permission and the last-alert date stay on the original device.
- Restore merges rather than replaces. For a matching article or card ID, the most recently updated copy wins. Independently created cards with the same word stay separate. Reading and review events with stable IDs are imported once. Older events without IDs use exact matching and preserve repeated occurrences where possible. Restoring an old file can bring back previously deleted entries.
- You can keep your current preferences by unchecking the preference option. An unset preference in the backup does not replace the destination setting. The browser may still require notification permission before alerts can run.
- Legacy deck-only files still transfer between the extension, website and phones, and now show a restore preview. The extension keeps its own storage and accepts deck-only files. Backup files over 32 MiB are rejected, and actual storage capacity depends on the browser.

## Accounts and manual sync

Neon Reader runs on a static host. Local use needs no credentials. [Connect an optional Supabase project](SETUP.md) for sign-in, a private article shelf and cross-device sync. A blank project configuration hides the account interface.

In **Library → Account & sync**, the single-article command copies only that article to the account shelf. For highlights, bookmarks, notes, cards, schedules, readings and reviews use **Sync learning across devices → Preview sync**, then confirm the merge on each device. Preference transfer is optional. Updates use the most recent version of each article or card. Deleting an item on one device does not delete other copies. The app shows the destination account before merging. Local data remains in the browser after sign-out.

## Tests

Run the following from the repository root. The tests use isolated local data. No live sign-in, email delivery or hosted database is needed.

- Run `node --test tests/*.test.js` for the JavaScript tests.
- Run `python tests/backup_browser.py` and `python tests/study_browser.py` with Python Playwright and Chromium available. Set `CHROMIUM_PATH` to the executable if needed. The tests cover offline use, bilingual quizzes, backup transfers, article-specific questions and insights, prompt privacy, delayed recall and a mocked two-device account flow.
- Run the optional [PostgreSQL policy test](tests/db-isolation.cjs) with PGlite as described at the top of that file. It applies the real migration to an isolated database with test identities.
