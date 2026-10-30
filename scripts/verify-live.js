import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

async function verifyLive() {
  const url = 'https://mimi-preposizioni.pages.dev/';
  console.log('Verifying live URL:', url);
  const res = await fetch(url);
  console.log('HTTP Status:', res.status, res.statusText);
  if (res.status !== 200) {
    throw new Error(`Expected HTTP 200, got ${res.status}`);
  }
  const text = await res.text();
  const sha = createHash('sha256').update(text, 'utf8').digest('hex');
  const root = resolve(import.meta.dirname, '..');
  const localReceiptRaw = await readFile(resolve(root, 'artifacts/build.json'), 'utf8');
  const localReceipt = JSON.parse(localReceiptRaw);

  const preps = ['ON', 'IN', 'UNDER', 'IN FRONT OF', 'BEHIND', 'NEXT TO', 'BETWEEN'];
  const allPresent = preps.every((p) => text.includes(p));

  const result = {
    verified_at: new Date().toISOString(),
    url,
    status: res.status,
    bytes: Buffer.byteLength(text, 'utf8'),
    live_sha256: sha,
    local_sha256: localReceipt.sha256,
    sha256_match: sha === localReceipt.sha256,
    has_title: text.includes('Mimi & The Magic Box'),
    has_all_7_prepositions: allPresent
  };

  await writeFile(resolve(root, 'artifacts/public-verification.json'), JSON.stringify(result, null, 2) + '\n', 'utf8');
  console.log('Verification summary:', JSON.stringify(result, null, 2));

  if (!allPresent || res.status !== 200) {
    throw new Error('Verification failed checks!');
  }
}

verifyLive().catch((e) => {
  console.error(e);
  process.exit(1);
});
