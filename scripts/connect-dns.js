import { createServer } from 'node:http';
import { randomBytes, createHash } from 'node:crypto';
import { once } from 'node:events';
import { writeFile, mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';

const zone = '6895ade34fe43248bda5a60dfe782e1a';
const desired = {
  type: 'CNAME',
  name: 'mimi.giacomel.info',
  content: 'mimi-preposizioni.pages.dev',
  ttl: 1,
  proxied: true
};

const client = '54d11594-84e4-41aa-b438-e81b8fa78ee7';
const redirect = 'http://localhost:8976/oauth/callback';
const scopes = 'account:read user:read zone:read dns_records:read dns_records:edit';

export function recordAction(records) {
  if (!Array.isArray(records)) throw new Error('Risposta DNS non valida');
  if (records.length === 0) return 'create';
  if (
    records.length === 1 &&
    records[0].name === desired.name &&
    records[0].type === 'CNAME' &&
    records[0].content.replace(/\.$/u, '') === desired.content &&
    records[0].proxied === true
  ) {
    return 'reuse';
  }
  throw new Error('Record preesistente diverso: nessuna modifica applicata');
}

export function callbackCode(url, state) {
  if (url.pathname !== '/oauth/callback' || url.searchParams.get('state') !== state) {
    throw new Error('Callback non valida');
  }
  if (url.searchParams.has('error')) {
    throw new Error('OAuth rifiutato: ' + url.searchParams.get('error'));
  }
  const code = url.searchParams.get('code');
  if (!code) throw new Error('Codice OAuth assente');
  return code;
}

async function authorize() {
  const verifier = randomBytes(48).toString('base64url');
  const state = randomBytes(24).toString('base64url');
  let resolveCode, rejectCode;
  const received = new Promise((yes, no) => {
    resolveCode = yes;
    rejectCode = no;
  });

  const server = createServer((req, res) => {
    const url = new URL(req.url, redirect);
    if (url.pathname !== '/oauth/callback') {
      res.writeHead(404).end();
      return;
    }
    if (url.searchParams.get('state') !== state) {
      res.writeHead(400).end('Callback non valida');
      return;
    }
    try {
      const code = callbackCode(url, state);
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(
        '<!doctype html><title>Cloudflare DNS</title><h1>Autorizzazione ricevuta</h1><p>Puoi tornare alla conversazione. La configurazione prosegue automaticamente.</p>'
      );
      resolveCode(code);
    } catch (error) {
      res.writeHead(400).end('Autorizzazione non concessa');
      rejectCode(error);
    }
  });

  server.listen(8976, '127.0.0.1');
  await once(server, 'listening');

  const url = new URL('https://dash.cloudflare.com/oauth2/auth');
  for (const [key, value] of Object.entries({
    response_type: 'code',
    client_id: client,
    redirect_uri: redirect,
    scope: scopes,
    state,
    code_challenge: createHash('sha256').update(verifier).digest('base64url'),
    code_challenge_method: 'S256'
  })) {
    url.searchParams.set(key, value);
  }

  console.log('Autorizza solo i permessi DNS da questo collegamento:\n' + url.href);
  const timer = setTimeout(() => rejectCode(new Error('Timeout autorizzazione DNS (5m)')), 300000);

  let code;
  try {
    code = await received;
  } finally {
    clearTimeout(timer);
    server.close();
  }

  const response = await fetch('https://dash.cloudflare.com/oauth2/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      client_id: client,
      code,
      code_verifier: verifier,
      redirect_uri: redirect
    }),
    signal: AbortSignal.timeout(20000)
  });

  const result = await response.json();
  if (!response.ok || !result.access_token) {
    throw new Error('Scambio OAuth non riuscito: ' + (result.error || response.status));
  }
  return result.access_token;
}

async function main() {
  const token = process.env.CLOUDFLARE_API_TOKEN || (await authorize());
  const base = 'https://api.cloudflare.com/client/v4/zones/' + zone + '/dns_records';

  const call = async (method, path = '', payload) => {
    const response = await fetch(base + path, {
      method,
      headers: {
        Authorization: 'Bearer ' + token,
        'Content-Type': 'application/json'
      },
      body: payload ? JSON.stringify(payload) : undefined,
      signal: AbortSignal.timeout(20000)
    });
    const result = await response.json();
    if (!response.ok || !result.success) {
      throw new Error(
        'API DNS HTTP ' + response.status + '; codici: ' + (result.errors || []).map((e) => e.code).join(',')
      );
    }
    return result.result;
  };

  const before = await call('GET', '?name=' + encodeURIComponent(desired.name));
  const action = recordAction(before);

  const artifacts = resolve(import.meta.dirname, '../artifacts');
  await mkdir(artifacts, { recursive: true });
  await writeFile(
    join(artifacts, 'dns-before.json'),
    JSON.stringify({ timestamp: new Date().toISOString(), records: before }, null, 2) + '\n',
    'utf8'
  );

  const record = action === 'create' ? await call('POST', '', desired) : before[0];
  const confirmed = await call('GET', '/' + record.id);

  if (recordAction([confirmed]) !== 'reuse') {
    throw new Error('Verifica DNS non riuscita');
  }

  const receipt = {
    timestamp: new Date().toISOString(),
    action,
    record: confirmed,
    rollback: action === 'create' ? 'Remove only the DNS record with this receipt ID if explicitly requested.' : 'No change applied.'
  };

  await writeFile(join(artifacts, 'dns-verification.json'), JSON.stringify(receipt, null, 2) + '\n', 'utf8');
  console.log(
    JSON.stringify({
      status: 'PASS',
      action,
      name: confirmed.name,
      type: confirmed.type,
      content: confirmed.content,
      proxied: confirmed.proxied
    })
  );
}

if (import.meta.filename === resolve(process.argv[1] || '')) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
