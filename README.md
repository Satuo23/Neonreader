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

Desktop Chrome users can unzip `neon-reader-chrome.zip` and load the extracted folder through Developer mode at `chrome://extensions`. Right-click selected text to open the card editor. Rebuild the zip after changes with `python3 -m zipfile -c neon-reader-chrome.zip cards/manifest.json cards/index.html cards/worker.js cards/words.js cards/cards.css cards/cards.js cards/theme.css`.

Browser data is stored locally. Use deck export and import to transfer cards and schedules between the extension, website and phones. Reading and review statistics belong to the browser profile where the activity took place.
