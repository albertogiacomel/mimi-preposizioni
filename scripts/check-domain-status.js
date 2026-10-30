import { readFile } from 'node:fs/promises';

const tomlPath = 'C:\\Users\\albyw\\AppData\\Roaming\\xdg.config\\.wrangler\\config\\default.toml';
const accountId = '291702df5c8eef8684918f4f92ca4c4d';
const projectName = 'mimi-preposizioni';

async function main() {
  const toml = await readFile(tomlPath, 'utf8');
  const token = toml.match(/oauth_token\s*=\s*"([^"]+)"/)[1];
  const url = `https://api.cloudflare.com/client/v4/accounts/${accountId}/pages/projects/${projectName}/domains`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` }
  });
  const data = await res.json();
  console.log(JSON.stringify(data.result, null, 2));
}

main().catch(console.error);
