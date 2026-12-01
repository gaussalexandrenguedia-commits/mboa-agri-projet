const $ = id => document.getElementById(id);
let token, accountId, registering = false, photo, previewUrl;

async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(path, { ...options, headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers
    } });
  } catch { throw Error('Connexion au serveur impossible.'); }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) {
    if (res.status === 401 && token) {
      logout();
      $('auth-status').textContent = 'Session expirée. Reconnectez-vous.';
    }
    throw Error(typeof data?.detail === 'string' && res.status < 500 ? data.detail :
      path.includes('admin') && typeof data?.detail === 'string' ? data.detail :
      res.status === 429 ? 'Trop de demandes. Réessayez plus tard.' : `Service indisponible ou données invalides (${res.status}).`);
  }
  return data;
}
const json = (body, headers) => ({ method:'POST', headers:{ 'Content-Type':'application/json', ...headers }, body:JSON.stringify(body) });
function submit(id, task) {
  $(id).addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget, button = form.querySelector('button:not([type=button])'), status = $(`${id}-status`);
    button.disabled = true;
    status.textContent = 'En cours…';
    try { status.textContent = await task(new FormData(form)) || ''; }
    catch (error) { status.textContent = error.message; }
    finally { button.disabled = id === 'scan' && !photo; }
  });
}
function authMode(value) {
  registering = value;
  $('name-row').hidden = !value;
  $('auth').elements.username.disabled = !value;
  $('auth').elements.username.required = value;
  $('auth').elements.password.autocomplete = value ? 'new-password' : 'current-password';
  $('auth-title').textContent = value ? 'Inscription' : 'Connexion';
  $('auth-submit').textContent = value ? 'Créer mon compte' : 'Se connecter';
  $('toggle').textContent = value ? 'J’ai déjà un compte' : 'Créer un compte';
}
$('toggle').onclick = () => { authMode(!registering); $('auth-status').textContent = ''; };
submit('auth', async fields => {
  const payload = Object.fromEntries(fields);
  payload.phone_number = payload.phone_number.trim();
  if (registering) {
    payload.username = payload.username.trim();
    await request('/auth/register', json(payload));
    authMode(false);
    $('auth').elements.password.value = '';
    return 'Compte créé. Connectez-vous avec votre numéro.';
  }
  const login = await request('/auth/login', json(payload));
  if (!login.access_token) throw Error('Le serveur n’a pas fourni de session.');
  token = login.access_token;
  accountId = payload.phone_number;
  $("chat-log").replaceChildren();
  conversation = [];
  showScreen("home");
  $('auth').reset();
  $('account').hidden = true;
  $('workspace').hidden = false;
  loadCommunes(token);
});
async function loadCommunes(session) {
  const select = $('scan').elements.commune_code;
  select.replaceChildren(new Option('Sans commune', ''));
  $('commune-status').textContent = 'Chargement des communes…';
  try {
    let page = 1, data, count = 0;
    do {
      data = await request(`/api/communes?page=${page}&page_size=100`);
      if (token !== session) return;
      for (const item of data.items) { select.add(new Option(item.name, item.code)); count++; }
    } while (++page <= data.pages);
    $('commune-status').textContent = count ? `${count} communes disponibles` : 'Aucune commune disponible.';
  } catch (error) { if (token === session) $('commune-status').textContent = error.message; }
}
function clearPhoto() {
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  photo = previewUrl = undefined;
  $('preview').removeAttribute('src');
  $('preview').hidden = true;
  $('remove-photo').hidden = true;
  $('analyze').disabled = true;
  scanStep(0);
}
function logout() {
  token = accountId = undefined;
  $('workspace').hidden = true;
  $('account').hidden = false;
  $('scan').reset();
  $('publish-alert').reset();
  $('publish-alert-status').textContent = '';
  $('alert-filter').reset();
  $('result').hidden = true;
  $('result-actions').hidden = true;
  $('scan-status').textContent = '';
  clearPhoto();
}
$('logout').onclick = logout;
for (const id of ['camera', 'gallery']) $(id).onchange = () => {
  const file = $(id).files[0];
  if (!file) return;
  clearPhoto();
  $(id === 'camera' ? 'gallery' : 'camera').value = '';
  $('result').hidden = true;
  $('result-actions').hidden = true;
  $('scan-status').textContent = '';
  photo = file;
  previewUrl = URL.createObjectURL(file);
  $('preview').src = previewUrl;
  $('preview').hidden = false;
  $('remove-photo').hidden = false;
  $('analyze').disabled = false;
  scanStep(1);
};
async function jpeg(file) {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(1, 1600 / Math.max(image.naturalHeight, image.naturalWidth));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', .85));
    if (!blob || blob.size > 4000000) throw Error();
    return blob;
  } catch { throw Error('Photo illisible ou trop lourde. Essayez une image JPEG ou PNG.'); }
  finally { URL.revokeObjectURL(url); }
}
submit('scan', async fields => {
  const result = $('result'), session = token;
  result.hidden = true;
  $("result-actions").hidden = true;
  if (!photo) throw Error('Prenez ou choisissez une photo.');
  if (!fields.get('commune_code')) fields.delete('commune_code');
  scanStep(2);
  fields.set('image', await jpeg(photo), 'scan.jpg');
  if (session !== token) return;
  const data = await request('/api/scans/diagnose', { method:'POST', headers:{'X-Mboa-Auto-Crop':'1'}, body:fields });
  if (session !== token) return;
  if (!data.disease_name) throw Error('Aucun diagnostic reçu.');
  const plant = data.plant_name || "Culture indéterminée";
  const level = data.severity_detected || data.severity_default;
  result.dataset.level = (level || '').toLowerCase();
  result.textContent = [plant, data.disease_name, `Niveau : ${level || 'non renseigné'}`, `Confiance : ${data.confidence} %`, data.symptoms, data.treatment_local && `Conseil local : ${data.treatment_local}`, data.treatment_chemical && `Conseil chimique : ${data.treatment_chemical}`].filter(Boolean).join('\n\n');
  result.hidden = false;
  $('result-actions').hidden = false;
  $('alert-from-scan').onclick = () => {
    showScreen('alerts');
    const form = $('publish-alert');
    form.elements.crop.value = plant.slice(0,80);
    const commune = $('scan').elements.commune_code;
    form.elements.commune.value = commune.value ? commune.selectedOptions[0].text : '';
    form.elements.message.value = `Diagnostic indicatif : ${data.disease_name}`.slice(0,400);
    form.elements.message.focus();
  };
  $('ask-from-scan').onclick = () => {
    showScreen('assistant');
    const field = $('chat').elements.question;
    field.value = `Le scan indique « ${data.disease_name} » pour ${plant}. Comment vérifier cette observation et quelles précautions prendre ?`.slice(0,700);
    field.focus();
  };
  scanStep(3);
  writeLocal("history", [{...data, plant_name:plant, timestamp: Date.now()}, ...readLocal("history", [])].slice(0, 40));
});
submit('admin', async fields => {
  const key = fields.get('api_key').trim();
  if (/^(models\/)?gemini-/i.test(key)) throw Error('gemini-2.5-flash est le nom du modèle. Collez la clé API créée dans Google AI Studio.');
  if (!/^[A-Za-z0-9._-]{20,256}$/.test(key)) throw Error('Collez uniquement la clé API, sans guillemets, préfixe ni texte autour.');
  $('admin').reset();
  const data = await request('/api/admin/gemini', json({api_key:key}, {'X-Admin-Name':fields.get('admin_name').trim(), 'X-Admin-Token':fields.get('admin_token')}));
  return `Clé testée et enregistrée (${data.model}). Réponse Gemini : ${data.reply}`;
});

function readLocal(kind, fallback) {
  try { return JSON.parse(localStorage.getItem(`mboa:${accountId}:${kind}`)) ?? fallback; }
  catch { return fallback; }
}
function writeLocal(kind, value) {
  try { localStorage.setItem(`mboa:${accountId}:${kind}`, JSON.stringify(value)); return true; }
  catch { return false; }
}
function showScreen(id) {
  $('menu-toggle').setAttribute('aria-expanded', 'false');
  for (const screen of document.querySelectorAll('.screen')) screen.hidden = screen.id !== id;
  for (const button of document.querySelectorAll('nav [data-screen]')) {
    if (button.dataset.screen === id) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  }
  if (id === 'history') loadHistory();
  if (id === 'alerts' || id === 'home') loadAlerts();
  if (id === 'settings') {
    const form = $('profile');
    form.reset();
    $('profile-status').textContent = '';
    const profile = readLocal('profile', {});
    for (const [name,value] of Object.entries(profile)) {
      if (name === 'consentement_alertes') form.elements[name].checked = value;
      else if (form.elements[name]) form.elements[name].value = value;
    }
  }
}
$('menu-toggle').onclick = () => {
  const menu = $('menu-toggle');
  menu.setAttribute('aria-expanded', String(menu.getAttribute('aria-expanded') !== 'true'));
};
$('workspace').addEventListener('keydown', event => {
  if (event.key === 'Escape' && $('menu-toggle').getAttribute('aria-expanded') === 'true') {
    $('menu-toggle').setAttribute('aria-expanded', 'false');
    $('menu-toggle').focus();
  }
});
for (const button of document.querySelectorAll('[data-screen]')) button.onclick = () => {
  const id = button.dataset.screen;
  showScreen(id);
  const heading = $(id).querySelector('h2');
  heading.tabIndex = -1;
  heading.focus();
};
function entry(title, text, target) {
  const card = document.createElement('details');
  const summary = document.createElement('summary');
  const body = document.createElement('p');
  summary.textContent = title;
  body.textContent = text;
  card.append(summary,body);
  target.append(card);
}
async function loadHistory() {
  const target = $('history-list'), session = token;
  target.textContent = 'Chargement…';
  const local = readLocal('history', []);
  let remote = [], notice = '';
  try { remote = await request('/api/scans?limit=50'); }
  catch (error) { notice = `Historique serveur indisponible : ${error.message}`; }
  if (token !== session) return;
  target.textContent = notice;
  const items = [...remote, ...local.filter(item => !item.id || !remote.some(scan => scan.id === item.id && scan.disease_name === item.disease_name))].sort((a,b) => b.timestamp - a.timestamp);
  if (!items.length && !notice) target.textContent = 'Pas encore de diagnostic.';
  for (const item of items) entry(`${item.disease_name} · ${new Date(item.timestamp).toLocaleDateString('fr')}`, [item.plant_name, item.symptoms, item.treatment_local, item.confidence != null && `Confiance : ${item.confidence} %`].filter(Boolean).join(' · '), target);
}
async function loadAlerts(crop = $('alert-filter').elements.crop.value.trim(), commune = $('alert-filter').elements.commune.value.trim()) {
  const target = $('alerts-list'), session = token;
  target.textContent = 'Chargement…';
  try {
    const alerts = await request('/api/web-alerts');
    if (session !== token) return;
    const latest = alerts[0]?.id ?? 0;
    if (!$('alerts').hidden && latest) writeLocal('seen-alert', latest);
    const unread = alerts.filter(alert => alert.id > readLocal('seen-alert', 0)).length;
    $('alert-badge').hidden = unread === 0;
    $('alert-badge').textContent = unread;
    const summary = $('home-summary');
    summary.replaceChildren();
    const last = readLocal('history', [])[0];
    if (last) entry('Dernier diagnostic sur cet appareil', `${last.plant_name || 'Culture indéterminée'} · ${last.disease_name}`,summary);
    for (const alert of alerts.slice(0,2)) entry(`Alerte récente · ${alert.crop}`, `${alert.commune} · ${alert.message}`,summary);
    const filtered = alerts.filter(alert => alert.crop.toLowerCase().includes(crop.toLowerCase()) && alert.commune.toLowerCase().includes(commune.toLowerCase()));
    target.textContent = filtered.length ? '' : 'Aucun signalement pour ce filtre.';
    for (const alert of filtered) entry(`${alert.crop} · ${alert.commune} · ${new Date(alert.created_at).toLocaleString('fr')}`, alert.message, target);
  } catch (error) { if (session === token) target.textContent = error.message; }
}
$('alert-filter').onsubmit = event => { event.preventDefault(); loadAlerts(event.currentTarget.elements.crop.value.trim()); };
let conversation = [];
submit('chat', async fields => {
  const question = fields.get('question').trim(), session = token;
  if (!question) return 'Écrivez une question.';
  const user = {role:'user',parts:[{text:question}]};
  const answer = await request('/api/ai/generate', json({contents:[...conversation.slice(-8), user],systemInstruction:{parts:[{text:'Assistant de conseil agricole général. Réponds en français et signale les limites de tes recommandations.'}]}}));
  if (session !== token) return;
  const text = answer.candidates?.[0]?.content?.parts?.map(part => part.text).filter(Boolean).join('\n');
  if (!text) throw Error('Aucune réponse de l’assistant.');
  conversation.push(user, {role:'model',parts:[{text}]});
  $('chat').reset();
  for (const message of [question,text]) { const card = document.createElement('article'); card.textContent = message; $('chat-log').append(card); }
});
submit('profile', async fields => {
  const profile = {...Object.fromEntries(fields),consentement_alertes:fields.has('consentement_alertes')};
  return writeLocal('profile',profile) ? 'Préférences enregistrées sur cet appareil.' : 'Stockage du navigateur indisponible.';
});

submit('publish-alert', async fields => {
  const session = token;
  await request('/api/web-alerts', json(Object.fromEntries(fields)));
  if (token !== session) return;
  $('publish-alert').reset();
  $('alert-filter').reset();
  await loadAlerts();
  return 'Alerte publiée pour tous les utilisateurs web.';
});
setInterval(() => {
  if (token && !document.hidden) loadAlerts();
}, 30000);

function scanStep(index) {
  [...$('scan-steps').children].forEach((step,i) => {
    if (i === index) step.setAttribute('aria-current','step');
    else step.removeAttribute('aria-current');
    step.classList.toggle('done',i < index);
  });
}
function resetScan() {
  clearPhoto();
  $('camera').value = $('gallery').value = '';
  $('result').hidden = $('result-actions').hidden = true;
  $('scan-status').textContent = '';
  $('camera').focus();
}
$('remove-photo').onclick = resetScan;
$('new-scan').onclick = resetScan;
$('photo-help').onchange = event => {
  $('photo-tip').textContent = ({blur:'Stabilisez le téléphone et touchez la feuille à l’écran pour faire la mise au point.',dark:'Placez la plante près d’une lumière naturelle, sans contre-jour.',far:'Approchez jusqu’à voir les nervures et les taches, sans zoom numérique.'})[event.target.value] || '';
};
