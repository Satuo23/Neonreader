'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {accountMode, checkRelease} = require('./beta-readiness.mjs');

// Alter only in-memory copies. Keep the real package and any configured
// project untouched throughout the test.
const read = name => readFileSync(join(__dirname,'..',name));
function inspect(changes, requireAccounts = false) {
  return checkRelease({requireAccounts, read(name) {
    return Object.hasOwn(changes,name) ? Buffer.from(changes[name]) : read(name);
  }});
}
const local = "const neonAccountConfig = {url:'', key:''};";
const configured = "const neonAccountConfig = {url:'https://sample.supabase.co', key:'sb_publishable_example'};";

test('the release includes all offline pages and a complete, up-to-date extension', () => {
  assert.deepEqual(checkRelease().errors, []);
});

test('local beta and account-enabled checks have distinct outcomes', () => {
  const disabled = inspect({'account-config.js': local});
  assert.equal(disabled.account,'disabled');
  assert.ok(!disabled.errors.some(error=>error.includes('Accounts')));
  assert.ok(inspect({'account-config.js': local},true).errors.some(error=>error.includes('disabled')));
  const active = inspect({'account-config.js': configured},true);
  assert.equal(active.account,'configured');
  assert.deepEqual(active.errors,disabled.errors);
});

test('incomplete or unsafe public configuration is rejected without exposing values', () => {
  for (const bad of [
    configured.replace('sb_publishable_example',''),configured.replace('https:', 'http:'),
    configured.replace('supabase.co','supabase.co.example'),configured.replace('sample','YOUR-PROJECT-REF'),
    configured.replace('sb_publishable_example','sb_secret_TEST_ONLY'),
    configured.replace('}',",privateKey:'TEST_ONLY'}"),configured+'throw Error();'
  ]) assert.equal(accountMode(bad),'invalid');
  const report = inspect({'account-config.js':configured.replace('sb_publishable_example','sb_secret_TEST_ONLY')});
  assert.ok(report.errors.some(e=>e.includes('account settings')));
  assert.doesNotMatch(JSON.stringify(report), /TEST_ONLY/);
});

test('broken cache files, script dependencies and share destinations are caught', () => {
  const manifest = JSON.parse(read('manifest.webmanifest'));
  manifest.share_target.action = './missing-page.html';
  const result = inspect({
    'dashboard.css':'.test {background:url(missing-hero.webp)}',
    'learning-metrics.js':'',
    'index.html':read('index.html').toString().replace('account-api.js','missing-api.js'),
    'manifest.webmanifest':JSON.stringify(manifest),
    'app.js':'const ='
  });
  for (const item of ['missing-hero.webp','learning-metrics.js','missing-api.js','missing-page.html','app.js']) {
    assert.ok(result.errors.some(e=>e.includes(item)),item);
  }
});

test('stale or corrupt extension downloads fail independently of the offline cache', () => {
  for (const change of [
    {'cards/words.js':'// changed since packing'},
    {'neon-reader-chrome.zip':read('neon-reader-chrome.zip').subarray(0,400)}
  ]) assert.ok(inspect(change).errors.some(error=>error.includes('Rebuild')));
  const worker = read('sw.js').toString().replace(/const assets\s*=\s*\[/, "const assets = ['neon-reader-chrome.zip',");
  assert.ok(inspect({'sw.js':worker}).errors.some(error=>error.includes('optional extension')));
});
