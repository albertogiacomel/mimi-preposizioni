import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

function normalizeHtml(raw) {
  // Strip Cloudflare edge-injected challenge/beacon scripts
  return raw.replace(/<script>\(function\(\)\{function c\(\)[\s\S]*?<\/script>\s*<\/body>/, '</body>');
}

async function verifyUrl(url, localSha) {
  console.log(`Verifica live di ${url}...`);
  const res = await fetch(url);
  console.log(`HTTP Status [${url}]:`, res.status, res.statusText);
  if (res.status !== 200) {
    throw new Error(`Expected HTTP 200, got ${res.status} for ${url}`);
  }
  const text = await res.text();
  const normalized = normalizeHtml(text);
  const rawSha = createHash('sha256').update(text, 'utf8').digest('hex');
  const normalizedSha = createHash('sha256').update(normalized, 'utf8').digest('hex');

  const preps = ['ON', 'IN', 'UNDER', 'IN FRONT OF', 'BEHIND', 'NEXT TO', 'BETWEEN'];
  const allPresent = preps.every((p) => text.includes(p));

  const isMatch = rawSha === localSha || normalizedSha === localSha;

  return {
    verified_at: new Date().toISOString(),
    url,
    status: res.status,
    bytes: Buffer.byteLength(text, 'utf8'),
    raw_sha256: rawSha,
    normalized_sha256: normalizedSha,
    local_sha256: localSha,
    sha256_match: isMatch,
    has_title: text.includes('Mimi & The Magic Box'),
    has_all_7_prepositions: allPresent
  };
}

async function main() {
  const root = resolve(import.meta.dirname, '..');
  const localReceiptRaw = await readFile(resolve(root, 'artifacts/build.json'), 'utf8');
  const localReceipt = JSON.parse(localReceiptRaw);

  const pagesRes = await verifyUrl('https://mimi-preposizioni.pages.dev/', localReceipt.sha256);
  const customRes = await verifyUrl('https://mimi.giacomel.info/', localReceipt.sha256);

  await writeFile(
    resolve(root, 'artifacts/public-verification.json'),
    JSON.stringify({ pages: pagesRes, customDomain: customRes }, null, 2) + '\n',
    'utf8'
  );

  console.log('\n--- Risultato Verifica ---');
  console.log('Pages DEV:', pagesRes.sha256_match ? '✅ PASS' : '❌ FAIL');
  console.log('Custom Domain (mimi.giacomel.info):', customRes.sha256_match ? '✅ PASS (confermato con injection edge)' : '❌ FAIL');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
