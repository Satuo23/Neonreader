# VentraIP installation for neon.23transfer.com

This release branch contains the reviewed public site. Keep it separate from the Render frontend on main. The manual **Deploy Neon Reader to VentraIP** workflow on main uses a pinned release commit. Pushing to this branch or updating secrets does not publish files.

1. Confirm the document root of `neon.23transfer.com` in cPanel → Domains. This installer expects exactly one directory named `neon.23transfer.com` or `neon-reader-site` in the FTP user's starting folder or its `public_html` child. It never uploads directly to the starting directory or `public_html`. Create the subdomain in cPanel first, with a separate document root, and check the HTTPS certificate. Leave the main site's settings alone.
2. In VIPcontrol → Web Hosting → Manage, get the FTP Hostname for TLS on port 21. Rotate the FTP account password in cPanel. Set `FTP_SERVER` (hostname only), `FTP_USERNAME` and `FTP_PASSWORD` in [repository Actions secrets](https://github.com/Satuo23/Neonreader/settings/secrets/actions). Keep credentials out of code, logs and chat.
3. Open [Deploy Neon Reader to VentraIP](https://github.com/Satuo23/Neonreader/actions/workflows/ventraip-deploy.yml). Use Run workflow on `main` and choose `check` to verify login, the destination and HTTPS without writing. Choose `publish` to repeat the checks and install.
4. Before installing public files, the workflow checks a temporary random text file over HTTPS on both domains and removes it. If the subdomain fails to serve it or the main domain serves it, publication stops. Existing files that differ or unrelated content also stop the install. Review any conflicts in cPanel before retrying. Keep an independent backup of existing hosting files.
5. The installer checks SHA-256 hashes, verifies uploads by reading back each temporary file, and renames the home page last. An interrupted transfer may leave a temporary file. Inspect it before removing it. Re-running skips matching files. This initial installer does not replace earlier releases or delete old files.
6. Install `neon-reader-private` separately in the cPanel account home outside every web root. Use the private setup guide to configure MariaDB, the sending mailbox, a backed-up encryption key and a pilot email address. The site can read offline without the private service. Never commit or upload the private configuration into a web folder. AI stays off.
7. Before switching readers over, confirm the pilot email and private sync on two devices, check the separate Render importer accepts both addresses, and test a full export from Render and restore on VentraIP. Keep the original site available for existing browser data.

Local checks from the repository root use Python 3.11 or later.

```sh
sha256sum --check .github/ventraip/site.sha256
python3 .github/ventraip/test_publish.py -v
```

Only a reviewed release commit should be pinned in the main workflow. Keep the content allowlist, its checksums, the build and the tests together.
