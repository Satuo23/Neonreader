# Neon Reader

A holographic reading trainer with English and Turkish tracks across 15 writing domains each. The Turkish passages are original, distinct readings. English includes 20 passages, with multiple choices in five domains. Turkish includes 15 passages.

Run `python3 -m http.server 3000` and open the site in your browser. No install or build step is required.

Choose a language, domain and passage, then finish reading before answering two comprehension questions. Words per minute is the passage word count divided by elapsed reading time. Answer time is excluded. A run counts toward the best verified pace when both answers are correct. Each language has separate dashboard statistics, stored in the current browser.

The passages are short practice samples, not standardized assessments. Familiarity and passage difficulty affect WPM. Compare unfamiliar passages and pay attention to comprehension as well as speed.

For a new language track, the first completed session becomes a baseline and stays visible as a reference. Existing history is preserved. Answer reviews show the selected answer, correct answer, and passage-specific explanation. The language choice is remembered on the device.
