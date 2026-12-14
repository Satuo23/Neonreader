// Untrusted pages run in a short-lived parser worker. JSDOM's default settings
// disable both script execution and the loading of embedded resources.
import { parentPort, workerData } from 'node:worker_threads';
import { JSDOM, VirtualConsole } from 'jsdom';
import { Readability } from '@mozilla/readability';
import extractor from '../article-extract.js';

const dom = new JSDOM(workerData.html, {
  url: workerData.url,
  virtualConsole: new VirtualConsole()
});
try {
  parentPort.postMessage(extractor.extract(dom.window.document, Readability));
} finally {
  dom.window.close();
}
