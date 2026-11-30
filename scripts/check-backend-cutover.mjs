// Non-mutating contract check before switching the web or Android API URL.
const routes = {
  '/auth/register': 'post',
  '/auth/login': 'post',
  '/api/communes': 'get',
  '/api/scans/diagnose': 'post',
  '/api/admin/gemini': 'post',
};

async function read(base, path) {
  const response = await fetch(new URL(path, base), {
    signal: AbortSignal.timeout(12_000),
    redirect: 'error',
  });
  if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
  return response.json();
}

async function check() {
  const input = process.argv[2];
  if (!input) throw new Error('Usage : node scripts/check-backend-cutover.mjs https://api.example.com');
  const base = new URL(input);
  if (base.protocol !== 'https:' || base.username || base.password) {
    throw new Error('Fournissez une URL HTTPS sans identifiants.');
  }
  const health = await read(base, '/health');
  if (!['ok', 'healthy'].includes(String(health.status).toLowerCase())) {
    throw new Error('Le backend ne signale pas un état sain.');
  }
  const spec = await read(base, '/openapi.json');
  const missing = Object.entries(routes)
    .filter(([path, method]) => !spec.paths?.[path]?.[method])
    .map(([path, method]) => `${method.toUpperCase()} ${path}`);
  if (missing.length) throw new Error(`Routes absentes : ${missing.join(', ')}`);
  console.log('Contrat web présent. Valider ensuite la connexion et un vrai scan avant de basculer.');
}

check().catch(error => { console.error(error.message); process.exitCode = 1; });
