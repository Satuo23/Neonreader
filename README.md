# Neon Reader 5.3 beta

A bilingual speed reading game with 100 English and 100 Turkish passages across 16 domains per language. Run `python3 -m http.server 3000` and visit `http://localhost:3000/`. Deploy the repository root as a static site over HTTPS.

## First visit

Open [Welcome](welcome.html) to try a short story with instant feedback. The sample creates no learning record. The main address, installed app and Android share target still open the reader directly. [Help](help.html) covers installation, common questions, privacy, beta terms and a feedback form. The form prepares a note to copy or download locally.

Choose **Today → Set up my reading plan** or **Settings → Reading plan**. Set a goal of one to three readings a day and choose up to three topics. Before recording a timed result, you can pick a starting level. The optional Classic check uses a real passage and two questions. A timed result counts toward progress. The next suggestion prioritises unread passages at your level, then missed skills, then the topics you selected. Resetting the plan keeps all your readings and articles.

Each language has a separate plan in this browser. Plans, drafts and backup reminder dates stay out of backups and account sync. After you save learning data, Today offers a backup reminder. Snooze it for 14 days or start a full backup download to defer it for 30 days. Check the downloaded file before moving devices or clearing storage.

See the [beta checklist](BETA.md) for release checks, device testing and moving to a new domain.

## Finding your way around

Open [Browse readings](index.html#readings) or use **Today → Browse 100 readings**. Each language has 20 passages at each of five levels. Search by title or topic, filter by level or choose **New**, **Unread** or **Long reads**. New shows the 60 course lessons in your current language. Unread uses your timed reading history in the selected language. Choose a passage to see its word count and choose a mode before the timer starts.

Use the bottom bar on phones or the top bar on desktop. **Today** puts the next reading or review first. Tap a count to open its section, or choose the difficulty, domain, passage and reading mode below. **Progress** has three views. Overview shows rank, recall and reading history. Skills breaks down comprehension, domains and languages. This week makes a report you can download or share.

The artwork, Manrope fonts and selected Lucide icons load from the site and are cached for offline use. Font and icon licences are in [cards/assets](cards/assets).

Back and Forward move between app sections. A reading, quiz and report share a single temporary history entry. Leaving a saved article attempts to record the position. If a bookmark cannot be saved, you can stay in the reader. Explicit reloads open Today.

## Courses and immersive reading

Open [Courses](index.html#courses) or choose **Today → Courses**. Psychology, Economics, Neuroscience, Philosophy and Systems Thinking each have 12 lessons in English and Turkish. Each course ends in a [long read](index.html#longreads) of 500–1,500 words. The two languages cover the same new concepts through localised readings. Estimated minutes cover reading time only.

Pick any lesson, review its objective, then choose your mode. Finish a timed reading and submit both quiz answers to complete the lesson, regardless of the score. Each title counts once in its language. Today offers the first unfinished lesson of the most recently studied incomplete course. Progress is reconstructed from saved quiz history, including restored backups.

In Classic, choose **Focus** to hide distractions. Choose **Listen** for the new player. It requires a matching speech voice that the browser identifies as local. Play or Practice words turns this reading into untimed practice. Tap a word and repeat it aloud. There is no microphone or speech grading. Resume repeats the current short phrase. Listening and practice quizzes add no speed, XP, timed history, placement or course credit. Article bookmarks and saved idea cards remain available.

## Classic reading tools

Open the sliders in Classic to change the typeface, margins, line spacing, page colour, guide, ruler height and sound. Tap a line to move the guide. Double-tap a word for dictionary options. The installed glossary is small. External dictionary links require a separate action. Swipe right to save selected text or a paragraph as a private idea card, or swipe left to page down. The lower toolbar offers the same controls. Treat the progress bar as an estimate based on how much of the passage is in view.

Rain, fireplace, ocean and deep space are synthesised on the device after Resume. Local narration can highlight words when the installed voice provides word events. Pausing or leaving stops the ambience. The 60 course pairs have a parallel view. Long stories with matching paragraph counts alternate the languages on narrow screens. When the counts differ, both versions are shown in full. Resuming a built-in passage or showing both languages switches to untimed practice. Restart from the beginning for a measured run.

## Discovery and Galaxy

[Discovery](index.html#discovery) offers ten journeys of 30 short lessons, each in both languages. Every ten lessons end with a case to think through. The sources under each explanation are further reading for that journey. Only opening a link connects to the publisher. The [weekly challenge](index.html#challenge) presents five self-rated questions each local Monday, favouring earlier completions. Discovery and challenge answers never contribute to reading history, quiz accuracy, reviews or XP.

Save an insight to make a regular concept card. In Galaxy, **Explore all stars** groups cards by subject or source. Search, zoom, filter difficult or due ideas and select any star. Connection suggestions compare shared words in the current language. Only the reader creates a link. Share cards display a preview of the question and answer including any quoted text. Review the preview before saving a PNG or sharing it.

In Library use **Manage → Collection** to group articles. Selecting Unfiled removes the assignment. Browse and Library can filter by estimated minutes. Library estimates use the remaining text. The reading tools, voice, built-in bookmark, collection names, Discovery progress and weekly answers are local to this browser and excluded from account sync and portable backups. Saved ideas, article positions and learning records continue to use the existing backup format.

## Progress reports

- **Overview** pairs speed and accuracy for comparable groups. First reads under 500 words and longer readings are compared separately. Earlier records with no word count are treated as short. Percentage points are the change in the displayed quiz percentages.
- **Words and ideas** shows 7 days, 4 weeks or 12 weeks ending today. Select a bar for exact dates and counts. Vocabulary counts distinct terms in the current deck, grouped by creation date in the selected language. Deleted cards drop out. Undated terms count only in the total. Idea recall uses self-ratings following at least 24 hours away from the card.
- **Skills** shows correct answers by subject across levels and modes. Highlights require at least two subjects with three distinct first readings apiece and different accuracy. The next step prioritises due ideas, then unseen practice at your current level in a lower-scoring subject when available.
- **Monthly** covers six local calendar months including the partial current month. Choose a measure and a month to see counts, first-read Classic pace across levels and lengths, scored inference where available, and personal recall after at least 24 hours. A recovery counts once per difficulty episode. A monthly PNG includes totals only.
- **This week** compares the latest seven local calendar days with the preceding seven in your current language. The downloadable PNG summarises activity across both languages, including rereads, with no titles, words or article content. Reports are generated on this device.

## Learning from articles

- **Today** suggests a reading, resumes the latest unfinished article or brings up due reviews. Estimated minutes use up to five recent perfect Classic first reads in the active language, with 200 WPM as the fallback. Quiz accuracy covers the current day and six preceding calendar days.
- **Library** saves links, imports and pasted articles separately per language. Search article text and notes, star favourites, filter by reading status, and resume unfinished text. Selecting **Finish reading** after resuming measures the remaining words and time only.
- In **Classic** mode, select a phrase or tap a section. Choose **Highlight**, **Bookmark** or **Idea card**. Use **Library → Highlights** to attach a note. Flow and Pulse keep a position in the text, and **Start over** returns to the beginning.
- **Idea cards** are available after any reading and from saved passages or highlights. Choose recognition, comprehension, inference, application or critical thinking, then answer in your own words. All 200 built-in readings have five individual writing prompts. Personal articles use editable templates. These are open questions that you rate yourself. The original two-question quiz keeps its separate score.
- **Study article** opens from the Library or a personal reading report. Add your own comprehension questions and key insights, then retrieve the answer before revealing it. This ungraded practice does not affect reading XP, quiz scores or scheduled reviews.
- The article workspace includes a reusable English or Turkish **AI question prompt**. Copy the template as-is or opt in to include the article text. Neon Reader never sends it to an AI service. If you run it elsewhere, verify the output against the reading and add the questions you want to keep.
- **Daily review** on Today opens due cards for the active language. An article's own due-review link limits the queue to that article. Key insights use the same spaced schedule, reveal-first self-rating and backup format as idea cards.
- **Galaxy** shows your saved ideas and the links you create. Select a star for its question, source, connections and review date. Up to seven appear at once, and the picker reaches every idea in the active language.
- **Cards** lets you select a language and card type independently of the interface. The first idea review is due in 24 hours. Try to answer before revealing the card. The optional recall draft is temporary. Subsequent reviews use the existing Again, Hard and Good schedule. **Progress** counts delayed self-ratings only after a gap of 24 hours or more since creation or the last review.

[Preview the knowledge galaxy with sample data](docs/Neon-Reader-Galaxy.png)

## Importing articles

1. In Android Chrome, install Neon Reader and share a public article to it. The library saves the link or selection immediately, even offline after installation. For a link you already saved, open **Library**. For a new URL, choose **Save article** and paste the address.
2. Tap **Import full text**. For longer saved excerpts this action is under **Manage**. Only this action requests the page. The preview includes the title, an author line when detected, headings and paragraphs as plain text.
3. Check both ends of the article and edit the preview. Choose **Save to library**, then **Read here**. This upgrades a link in place, retaining its ID and favourite status. If there was already text, **Save a copy** leaves the original and its notes, bookmarks and study links intact.

The editor keeps unsaved changes in this browser. After closing, use **Library → Resume draft** in the same language. Opening a draft never starts a network request. **Discard draft** removes that draft without changing your library. A private or incomplete URL may be omitted, and the editor warns when storage fails. Drafts are outside the backup and sync formats. Save the article before moving to another device or clearing site data.

Some publishers restrict cross-origin browser requests, require scripts or a subscription, or only serve an excerpt. The importer cannot guarantee a complete article. Use **Open original** and paste text you have permission to save, or use **Open file** for a local UTF-8 HTML or TXT file. Files work offline and stay on the device. The page or file limit is 2 MiB and the saved text limit is 80,000 characters. Automatic extraction skips very short pages and known access notices.

Use public links only. Android's existing GET share target puts the shared fields in the initial URL. The worker normally handles this locally, but without an active worker the site host can receive the query. The app removes share fields from browser history. Import requests omit cookies, credentials, fragments and common tracking parameters. The original link remains in the library and in exported backups.

The live site sends the public link to the [Neon Reader import service](importer/README.md) when you select **Import full text**. The service fetches the public page without your publisher login. The first request after a period of inactivity may take about a minute. The browser copy of Mozilla Readability 0.6.0 is vendored unmodified from the locked npm package under [Apache 2.0](vendor/readability/Apache-2.0.txt).

## Practice

- Classic measures your own pace. Flow highlights successive groups of words. Pulse displays groups of three. Adjust the pace before starting, and pause for text size and spacing controls.
- Each language and reading mode has a separate starting point. Timed quizzes require at least three seconds and a measured pace no higher than 900 WPM. These are app rules for accidental finishes. You can restart or answer for practice without saving a timed result. Existing history and XP remain intact. If storage fails, retry or download just the session and restore it later using the usual backup preview.
- Three consecutive perfect scores on different passages at one level suggest a higher level. Two consecutive misses on different passages at one level suggest an easier reading. Among unread texts at the suggested level, recent missed skills guide the choice. The five levels are editorial estimates.
- Progress separates first reads and rereads. Seeing a passage in another mode still counts as prior exposure. The chart compares equal groups of up to three new texts at one level, in the same language and mode, with matching target pace for Flow or Pulse. A single pair is descriptive. Skill scores use first reads, and each passage can fill only one segment on the domain map.
- Idea card self-ratings group actual review gaps into 1–6, 7–29 and 30+ days. Each review counts once. Cards without known gaps are excluded from these figures. Quiz accuracy is scored independently. The downloadable seven-day report covers activity in both languages.
- In the library, paste a text for timed practice or revisit words rated Hard or Again. The app looks for another passage with the word and otherwise creates a short practice story from the card.
- Tap a word after a session to save the sentence with a flashcard. A small built-in glossary works offline. For a missing entry, only **Look up** sends the term to Free Dictionary for English or TDK for Turkish. Pronunciation uses device speech synthesis.

## Devices

Settings offers themes, privacy information, installation, browser alerts while the site is open and a recurring calendar reminder. Installation and offline use require a first visit via HTTPS or localhost. Settings reports offline readiness and offers a retry on failure. The extension ZIP downloads separately when online. Change the cache version in `sw.js` when publishing updates to cached files.

Desktop Chrome users can unzip `neon-reader-chrome.zip` and load the extracted folder through Developer mode at `chrome://extensions`. Right-click selected text to open the card editor. Rebuild the zip from the repository root with `(cd cards && zip -X ../neon-reader-chrome.zip manifest.json index.html worker.js words.js cards.css cards.js theme.css backup.js review.js interface.js interface.css assets/*)`.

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

- With Node 24.15 or later in the 24.x series, run `npm ci --prefix importer --ignore-scripts`, then `node --test tests/*.test.js importer/test/*.test.mjs`. This also checks that the offline Readability asset matches the pinned package.
- Run `python tests/studio_browser.py` for offline Discovery, swipe and undo, narration events, paired practice, reading position, Galaxy, reports, collections and reminder settings. Set `NEON_TEST_BROWSER=webkit` for the WebKit run.
- Run `python tests/readings_browser.py` for offline passage discovery, bilingual search, quizzes and idea prompts.
- Run `python tests/design_browser.py` for offline navigation, reading modes, responsive layouts and the progress views in English and Turkish.
- Run `python tests/navigation_browser.py` and `python tests/drafts_browser.py` for Back, Forward, enlarged text, offline drafts, storage limits and concurrent tabs.
- Run `python tests/offline_privacy_browser.py` for failed installs, retries, glossary privacy and the packaged extension. Run `python tests/progress_browser.py` for timing, failed history writes, session recovery, and comparisons.
- Run `python tests/import_browser.py` for simulated mobile shares with mocked publisher and importer responses, offline file import, duplicate detection and backup checks. This does not exercise the Android system share sheet.
- Run `python tests/backup_browser.py` and `python tests/study_browser.py` with Python Playwright and Chromium available. Set `CHROMIUM_PATH` to the executable if needed. The tests cover offline use, bilingual quizzes, backup transfers, article-specific questions and insights, prompt privacy, delayed recall and a mocked two-device account flow.
- Run the optional [PostgreSQL policy test](tests/db-isolation.cjs) with PGlite as described at the top of that file. It applies the real migration to an isolated database with test identities.
- Run `python tests/onboarding_browser.py`, `python tests/help_browser.py`, `python tests/backup_reminder_browser.py` and `python tests/account_browser.py` for the public pages, local reading plan, backup prompts and simulated account failures.
