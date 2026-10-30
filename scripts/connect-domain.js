import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const tomlPath = 'C:\\Users\\albyw\\AppData\\Roaming\\xdg.config\\.wrangler\\config\\default.toml';
const accountId = '291702df5c8eef8684918f4f92ca4c4d';
const zoneId = '6895ade34fe43248bda5a60dfe782e1a';
const projectName = 'mimi-preposizioni';
const desiredDomain = 'mimi.giacomel.info';

async function getToken() {
  const toml = await readFile(tomlPath, 'utf8');
  const tokenMatch = toml.match(/oauth_token\s*=\s*"([^"]+)"/);
  if (!tokenMatch) throw new Error('Token non trovato');
  return tokenMatch[1];
}

async function attachPagesDomain(token) {
  console.log(`Collegamento di ${desiredDomain} al progetto Pages ${projectName}...`);
  const url = `https://api.cloudflare.com/client/v4/accounts/${accountId}/pages/projects/${projectName}/domains`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ name: desiredDomain })
  });

  const data = await res.json();
  console.log('Pages domain API status:', res.status, data.success ? 'SUCCESS' : 'FAILURE');
  return data;
}

async function checkDns(token) {
  console.log(`Verifica record DNS per ${desiredDomain}...`);
  const url = `https://api.cloudflare.com/client/v4/zones/${zoneId}/dns_records?name=${encodeURIComponent(desiredDomain)}`;
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  });
  const data = await res.json();
  return { status: res.status, data };
}

async function main() {
  const token = await getToken();
  const pagesResult = await attachPagesDomain(token);
  console.log('Pages Result:', JSON.stringify(pagesResult, null, 2));

  const dnsResult = await checkDns(token);
  console.log('DNS Result:', JSON.stringify(dnsResult, null, 2));
}

main().catch(console.error);
