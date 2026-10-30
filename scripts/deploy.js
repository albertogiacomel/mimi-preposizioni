import { readFile, writeFile } from 'node:fs/promises';
import { execSync } from 'node:child_process';
import { resolve } from 'node:path';

const tomlPath = 'C:\\Users\\albyw\\AppData\\Roaming\\xdg.config\\.wrangler\\config\\default.toml';
const accountId = '291702df5c8eef8684918f4f92ca4c4d';
const projectName = 'mimi-preposizioni';

async function getValidToken() {
  const toml = await readFile(tomlPath, 'utf8');
  const tokenMatch = toml.match(/oauth_token\s*=\s*"([^"]+)"/);
  const expMatch = toml.match(/expiration_time\s*=\s*"([^"]+)"/);
  const refMatch = toml.match(/refresh_token\s*=\s*"([^"]+)"/);

  if (!tokenMatch || !refMatch) throw new Error('Wrangler credentials non trovate in default.toml');

  const expTime = expMatch ? new Date(expMatch[1]).getTime() : 0;
  // If expired or expiring in < 5 mins, refresh
  if (Date.now() > expTime - 300000) {
    console.log('Token scaduto o in scadenza, refresh in corso...');
    const res = await fetch('https://dash.cloudflare.com/oauth2/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        client_id: '54d11594-84e4-41aa-b438-e81b8fa78ee7',
        refresh_token: refMatch[1]
      })
    });
    const data = await res.json();
    if (!data.access_token) throw new Error('Refresh fallito: ' + JSON.stringify(data));
    const newToml = `oauth_token = "${data.access_token}"\nexpiration_time = "${new Date(Date.now() + data.expires_in * 1000).toISOString()}"\nrefresh_token = "${data.refresh_token || refMatch[1]}"\nscopes = [ "user:read", "offline_access", "account:read", "pages:write" ]\n`;
    await writeFile(tomlPath, newToml, 'utf8');
    return data.access_token;
  }

  return tokenMatch[1];
}

async function main() {
  const token = await getValidToken();
  const env = {
    ...process.env,
    CLOUDFLARE_API_TOKEN: token,
    CLOUDFLARE_ACCOUNT_ID: accountId
  };

  const root = resolve(import.meta.dirname, '..');
  console.log('Verifica esistenza progetto Pages:', projectName);

  try {
    const listOut = execSync('npx wrangler pages project list', { env, cwd: root, encoding: 'utf8' });
    if (!listOut.includes(projectName)) {
      console.log(`Progetto ${projectName} non trovato, creazione in corso...`);
      execSync(`npx wrangler pages project create ${projectName} --production-branch=main --force`, {
        env,
        cwd: root,
        encoding: 'utf8'
      });
      console.log(`Progetto ${projectName} creato con successo.`);
    } else {
      console.log(`Progetto ${projectName} già esistente.`);
    }
  } catch (err) {
    console.warn('Controllo lista progetti:', err.message);
  }

  console.log('Deploy dist su Cloudflare Pages...');
  const deployOut = execSync(`npx wrangler pages deploy dist --project-name=${projectName} --branch=main`, {
    env,
    cwd: root,
    encoding: 'utf8'
  });
  console.log(deployOut);
}

main().catch((e) => {
  console.error('Errore durante il deploy:', e);
  process.exit(1);
});
