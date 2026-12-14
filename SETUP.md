# Connect Neon Reader to Supabase

Run Neon Reader as a static site on Render. Local reading, cards, highlights, the knowledge galaxy and file transfers work without a Supabase project. With [account-config.js](account-config.js) blank, the app hides account controls in Settings and Library. Leave it blank to run the local-only version.

## Set up a project

1. Sign in at the [Supabase dashboard](https://supabase.com/dashboard). Create an organisation if you need one. Choose **New project**, enter a name such as **Neon Reader**, generate and securely store the database password, and choose a region. For primarily Australian readers, consider Sydney if available. Check the selected plan before creating the project.
2. In the project's **SQL Editor**, create a query. Paste the entire [database setup script](supabase/neon-reader.sql) and run it. This also upgrades a project that already has the Read Later shelf. The script keeps existing rows and sets access rules on both tables. Check that the Data API is enabled for the public schema and row-level security is enabled on both tables.
3. Under **Authentication**, enable the Email provider, allow new signups, keep **Confirm email** enabled and set the Site URL to `https://neonreader.onrender.com/` in URL Configuration. Use a site you control if your domain differs.
4. In **Authentication → Email Templates**, edit the Magic Link template to send a code. Also set the Confirm Signup template to use the code for new registrations if your project uses that template. Use a numeric code of 6 to 10 digits. A sample body follows.

```html
<p>Neon Reader verification code / Neon Reader doğrulama kodu</p>
<p><strong>{{ .Token }}</strong></p>
<p>If you didn’t request this code, ignore this email.</p>
<p>Bu kodu sen istemediysen e-postayı yok sayabilirsin.</p>
```

5. For public sign-in, configure a [custom SMTP provider](https://supabase.com/docs/guides/auth/auth-smtp) in Supabase's Authentication settings. Verify your sending address with that provider, then supply its host, port and credentials in Supabase. The default mail service is restricted to team addresses. Check that your provider can deliver to your test mailboxes before opening registration.
6. Find the project URL and publishable key in **Connect** or **Project Settings → API Keys**. Copy only those two public values into [account-config.js](account-config.js).

```js
const neonAccountConfig = {
  url:'https://YOUR-PROJECT-REF.supabase.co',
  key:'sb_publishable_REPLACE_WITH_YOUR_PUBLIC_KEY'
};
```

The site serves every file in the static root publicly. Keep all passwords, secret keys, service-role keys, email credentials and private backups out of that root and the Git repository. Protect data with the included database policies. The publishable key identifies the project, while the signed-in session determines which rows a reader can access.

## Test without connecting to Supabase

Run `node --test tests/account.test.js tests/cloud-sync.test.js` and `python3 tests/account_browser.py`. The browser test needs Playwright and Chromium. Set `CHROMIUM_PATH` if the executable is outside your search path. The test simulates signup, code errors, sign-in, a cancelled copy, stale data, rate limits, sync and offline sign-out. It intercepts all account traffic and sends no email. These tests cannot verify SMTP delivery or database policies.

## Verify on a development copy

1. Run `python3 -m http.server 3000` at the repository root. Open `http://localhost:3000/` using a fresh browser profile. Run the following tests with sample text and accounts you own.
2. Open **Settings → Account & sync** or **Library → Account & sync**. Choose **Create account** for a new address. Confirm email delivery and enter the code. Choose **Manage → Copy article to account** on a local article. Cancel the confirmation once, then confirm the title and destination. Check that a second account in a separate browser profile has an empty shelf and sync copy. Choose **Sign in** for the original account in a fresh profile and confirm that its saved article appears.
3. Make a highlight, create a concept card and complete a review. In the signed-in Library, open **Sync learning across devices**, then **Preview sync**. Check the counts and account address. Cancel once and verify nothing was uploaded, then preview again and choose **Merge**.
4. Sign in as the same reader on a second browser profile. Preview, merge and reload. Confirm that article text, highlights, cards, reading history and review schedule match. Run another preview and check for zero changes.
5. Preview new changes on both devices before merging. Complete one merge. The other device must request a new preview if its copy became stale. Confirm that a second user cannot access the first user's sync copy. Test offline reading after visiting online.
6. Deploy the configured static files only after these checks. Change the cache version in [sw.js](sw.js) whenever the configuration changes so installed apps can update. Close existing site tabs and reopen to activate the new service worker.

## What sync does

- **Sign in** requests a code for an existing account with account creation disabled. **Create account** permits a new registration. If the address already has an account, the code can sign that reader in. Use the latest code, **Send another code** if one expires or **Start over** to change the address. Signing in never uploads local learning data.
- **Copy article to account** puts a single title, URL, language and text on the Read Later shelf. Saving the same ID again leaves the existing shelf copy unchanged. Use full sync to transfer edits, highlights, positions and cards. A shelf article enters full sync once saved on the device.
- **Sync learning across devices** is manual. Preview checks the current account copy and calculates changes without writing. Confirming merges both language tracks, including all locally saved articles and notes, cards, schedules, readings and reviews. Run it on the first device, then on the second. Each account has one current sync copy, with a 32 MiB limit. Browser storage may be smaller.
- The newest timestamp wins for each matching article or card, including its annotations or schedule. Changes to different fields of the same article on separate devices do not combine. Keep clocks accurate and sync before switching devices. Readings and reviews retain their history. Deletions do not propagate. Removed items can return from another device.
- Settings stay separate by default. Optional transfer applies saved settings in the chosen direction, including language, theme, typography and the reminder preference. Browser notification permission remains per device.
- **Delete sync copy** removes that account's full snapshot only. The Read Later shelf and local data remain. The session is stored in the current tab’s session storage. Signing out clears the local session immediately. If the server cannot be reached, remote sign-out is unconfirmed. Local data, including imported copies, stays in the browser profile. Use separate browser profiles on shared devices.
- If the connection drops or the browser runs out of space during a merge, the cloud write may have succeeded before local restore. Check storage and preview again. Keep independent file backups for recovery.

See Supabase's [email OTP guide](https://supabase.com/docs/guides/auth/auth-email-passwordless), [publishable keys](https://supabase.com/docs/guides/api/api-keys) and [row-level security guidance](https://supabase.com/docs/guides/database/postgres/row-level-security).
