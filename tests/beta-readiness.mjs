// Offline checks of this repository's static bundle. No deploy, login or network calls.
import {readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import {Script} from 'node:vm';
import {crc32, inflateRawSync} from 'node:zlib';
import accounts from '../account-api.js';

const root = join(import.meta.dirname, '..');
const extension = 'neon-reader-chrome.zip';
const pages = ['index.html', 'cards/index.html', 'welcome.html', 'help.html'];
const local = 'https://reader.invalid/';
const file = name => readFileSync(join(root, name));

// Accept only the two literal public fields shown in SETUP.md. Never execute
// the configuration or include its contents in release logs.
export function accountMode(source) {
  const code = source.replace(/^\s*\/\/.*$/gm, '').trim();
  const object = /^const\s+neonAccountConfig\s*=\s*\{([^{}]*)\}\s*;?$/.exec(code);
  if (!object || /sb_secret_/i.test(source)) return 'invalid';
  const fields = object[1].replace(/,\s*$/, '').split(',');
  const config = {};
  for (const entry of fields) {
    const field = /^\s*(['"]?)(url|key)\1\s*:\s*(['"])([^'"\\\s]*)\3\s*$/.exec(entry);
    if (!field || Object.hasOwn(config,field[2])) return 'invalid';
    config[field[2]] = field[4];
  }
  if (config.url === '' && config.key === '') return 'disabled';
  if (/replace_with|your-project-ref/i.test(code)) return 'invalid';
  return accounts.client(config, {getItem:()=>null}, ()=>{ throw Error('Offline only'); }) ?
    'configured' : 'invalid';
}

// Compare the small, unencrypted ZIP produced by the README command directly
// against cards/. Never unpack files or use archive names as unchecked paths.
function verifyExtension(read) {
  const zip = read(extension);
  const expected = new Set(['manifest.json','worker.js','words.js','backup.js','review.js',
    'index.html','interface.js','interface.css','cards.js','cards.css','theme.css',
    ...readdirSync(join(root,'cards/assets')).map(name=>'assets/'+name)]);
  const end = zip.lastIndexOf(Buffer.from('PK\x05\x06'));
  if (end < 0 || end + 22 !== zip.length || zip.readUInt16LE(end+10) !== expected.size) return false;
  let pos = zip.readUInt32LE(end+16);
  while (pos < end) {
    if (zip.readUInt32LE(pos) !== 0x02014b50) return false;
    const method = zip.readUInt16LE(pos+10);
    const size = zip.readUInt32LE(pos+20);
    const length = zip.readUInt16LE(pos+28);
    const name = zip.toString('utf8',pos+46,pos+46+length);
    const header = zip.readUInt32LE(pos+42);
    if (!expected.delete(name) || ![0,8].includes(method) ||
        zip.readUInt32LE(header) !== 0x04034b50 ||
        zip.toString('utf8',header+30,header+30+zip.readUInt16LE(header+26)) !== name) return false;
    const start = header+30+zip.readUInt16LE(header+26)+zip.readUInt16LE(header+28);
    const bytes = zip.subarray(start,start+size);
    const source = read('cards/'+name);
    if (source.length !== zip.readUInt32LE(pos+24) || crc32(source) !== zip.readUInt32LE(pos+16) ||
        !source.equals(method === 0 ? bytes : inflateRawSync(bytes,{maxOutputLength:source.length}))) return false;
    pos += 46 + length + zip.readUInt16LE(pos+30) + zip.readUInt16LE(pos+32);
  }
  return !expected.size && pos === end;
}

export function checkRelease({read = file, requireAccounts = false} = {}) {
  const errors = new Set();
  const load = name => {
    try {
      const data = read(name);
      if (data.length) return data.toString('utf8');
    } catch {}
    errors.add('Missing or empty file: '+name);
    return '';
  };
  const worker = load('sw.js');
  const cache = worker.match(/const\s+cacheName\s*=\s*['"](neon-reader-v[\w.-]+)['"]/i)?.[1];
  if (!cache || /^neon-reader-v4\.2(?:[.-]|$)/.test(cache)) errors.add('Update the 4.2 worker cache name.');
  const list = worker.match(/const\s+assets\s*=\s*\[([\s\S]*?)\]/)?.[1] || '';
  const assets = [...list.matchAll(/['"]([\w./-]+)['"]/g)].map(m=>m[1]);
  const shell = new Set(assets);
  if (shell.size !== assets.length) errors.add('Duplicate worker asset.');
  if (shell.has(extension)) errors.add('Keep the optional extension outside the offline install.');
  const cached = (ref, page) => {
    try {
      const url = new URL(ref, local+page);
      if (url.origin === new URL(local).origin && shell.has(url.pathname.slice(1))) return;
    } catch {}
    errors.add('Uncached or invalid link in '+page+': '+String(ref).split(/[?#]/)[0]);
  };
  for (const name of [...pages, 'manifest.webmanifest','account-config.js']) cached(name,'sw.js');
  for (const name of ['sw.js',...shell]) {
    if (!/^[\w.-]+(?:\/[\w.-]+)*$/.test(name) || name.split('/').some(part=>part==='.' || part==='..')) {
      errors.add('Invalid cache path in sw.js');
      continue;
    }
    const source = name === 'sw.js' ? worker : load(name);
    if (name.endsWith('.js')) {
      try { new Script(source); } catch { errors.add('Invalid script syntax: '+name); }
    }
    if (name.endsWith('.css')) {
      for (const [,ref] of source.matchAll(/url\(\s*['"]?([^'")\s]+)/gi)) {
        if (!/^(data:|#)/i.test(ref)) cached(ref,name);
      }
    }
  }
  for (const page of pages) {
    const html = load(page).replace(/<!--[\s\S]*?-->/g,'');
    const scripts = [];
    for (const [tag] of html.matchAll(/<(?:script|link)\b[^>]*>/gi)) {
      const script = /^<script/i.test(tag);
      if (!script && !/\brel=['"](?:stylesheet|icon|apple-touch-icon|manifest|preload)['"]/i.test(tag)) continue;
      const ref = tag.match(/\b(?:src|href)\s*=\s*['"]([^'"]+)['"]/i)?.[1];
      if (ref) {
        cached(ref,page);
        if (script) scripts.push(ref.replace(/^\.\//,''));
      }
    }
    if (!scripts.length || new Set(scripts).size !== scripts.length) errors.add('Missing or repeated scripts in '+page);
    const required = page === 'index.html' ? ['account-config.js','account-api.js','learning-metrics.js','app.js'] :
      page === 'cards/index.html' ? ['words.js','backup.js','review.js','cards.js'] : [page.replace('.html','.js')];
    if (required.some(name=>!scripts.includes(name) || scripts.indexOf(name)>scripts.indexOf(required.at(-1)))) {
      errors.add('Check entry script and prerequisites in '+page);
    }
  }
  try {
    const manifest = 'manifest.webmanifest';
    const {start_url,share_target,icons} = JSON.parse(load(manifest));
    cached(start_url,manifest);
    cached(share_target.action,manifest);
    if (share_target.method !== 'GET' || ['title','text','url'].some(k=>share_target.params[k] !== 'share_'+k)) {
      errors.add('Share target differs from the reader handler.');
    }
    if (![192,512].every(n=>icons.some(icon=>icon.sizes === n+'x'+n))) errors.add('Missing install icons.');
    for (const icon of icons) cached(icon.src,manifest);
  } catch { errors.add('Check manifest.webmanifest.'); }
  let packaged = false;
  try { packaged = verifyExtension(read); } catch {}
  if (!packaged) errors.add('Rebuild neon-reader-chrome.zip from cards/ using README.md.');
  const account = accountMode(load('account-config.js'));
  if (account === 'invalid') errors.add('Invalid public account settings. See SETUP.md or leave both fields blank.');
  if (requireAccounts && account === 'disabled') errors.add('Accounts were requested but are disabled.');
  return {errors:[...errors],account,cache,assets:shell.size};
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  if (args.some(arg=>arg !== '--require-accounts')) {
    console.error('Usage: node tests/beta-readiness.mjs [--require-accounts]');
    process.exitCode = 2;
  } else {
    const result = checkRelease({requireAccounts:args.includes('--require-accounts')});
    for (const message of result.errors) console.error('FAIL  '+message);
    if (result.errors.length) process.exitCode = 1;
    else console.log('PASS  Offline package checks · '+result.cache+' · '+result.assets+' cached files');
    console.log('Account configuration · '+result.account);
    console.log('Device behaviour, email delivery and live services need separate checks. See BETA.md.');
  }
}
