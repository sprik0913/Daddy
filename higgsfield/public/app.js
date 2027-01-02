const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...kids);
  return n;
};
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(`studio.${k}`)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(`studio.${k}`, JSON.stringify(v)); } catch { /* storage full or blocked */ } },
};

const LABELS = {
  aspect_ratio: 'Shape', duration: 'Length', resolution: 'Resolution', quality: 'Quality', batch_size: 'How many',
  sound: 'Sound', generate_audio: 'Sound', enhance_prompt: 'Improve my prompt', genre: 'Genre', era: 'Era', light: 'Light',
  pacing: 'Pacing', camera_movement: 'Camera move', camera_lens: 'Lens', camera_model: 'Camera',
  camera_aperture: 'Focus', color_palette: 'Colors',
};
const CREATIVE = new Set(['genre', 'era', 'light', 'pacing', 'camera_movement', 'camera_lens', 'camera_model', 'camera_aperture', 'color_palette']);
const SHAPES = { '16:9': 'Wide 16:9', '9:16': 'Phone 9:16', '1:1': 'Square 1:1', auto: 'Automatic', adaptive: 'Automatic' };
const DONE = ['completed', 'failed', 'nsfw', 'canceled'];

let config = { models: [] };
let passcode = store.get('passcode', '');
let kind = store.get('kind', 'video');
let chosen = store.get('chosen', {}); // model per kind
let options = store.get('options', {}); // option values, shared across models
let photos = []; // { preview, url }
let jobs = store.get('jobs', []);
let styles = null;
let pendingKey = null; // reused if a submit fails midway, so a retry can't be charged twice
let costTimer, costRun = 0;
let estimate = null; // dollars for the current settings
let filter = 'all';

class ApiError extends Error { constructor(m, status) { super(m); this.status = status; } }

async function api(path, { method = 'GET', body, type = 'application/json' } = {}) {
  let res;
  try {
    res = await fetch(`/api/${path}`, {
      method,
      headers: { 'x-studio': '1', 'x-app-passcode': encodeURIComponent(passcode), ...(body ? { 'content-type': type } : {}) },
      body: body instanceof Blob ? body : body && JSON.stringify(body),
    });
  } catch { throw new ApiError('No connection. Check your internet and try again.', 0); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && data.error === 'Wrong passcode.') showLock();
    throw new ApiError(data.error || 'Something went wrong.', res.status);
  }
  return data;
}

/* ---------- composer ---------- */

const model = () => config.models.find((m) => m.id === $('model').value);
const endpoint = () => (photos.length && model().image) || model().text;
const maxPhotos = () => {
  const i = model().image?.images;
  return !i ? 0 : i.image_urls || (i.last_image_url || i.end_image_url ? 2 : 1);
};

function setKind(k) {
  kind = k;
  store.set('kind', k);
  document.body.dataset.mode = k;
  for (const b of document.querySelectorAll('[data-kind]')) b.setAttribute('aria-pressed', b.dataset.kind === k);
  const list = config.models.filter((m) => m.kind === k);
  $('model').replaceChildren(...list.map((m) => el('option', { value: m.id, textContent: m.name })));
  if (list.some((m) => m.id === chosen[k])) $('model').value = chosen[k];
  showModel();
}

function choices(key, spec) {
  if (spec.type === 'boolean') return [[true, 'On'], [false, 'Off']];
  const vals = spec.enum || Array.from({ length: spec.maximum - spec.minimum + 1 }, (_, i) => spec.minimum + i);
  return vals.map((v) => {
    const s = String(v);
    if (key === 'aspect_ratio') return [v, SHAPES[s] || s];
    if (key === 'duration') return [v, `${s} seconds`];
    const words = s.replace(/^f(14|4|11)-/, (_, n) => `f/${n === '14' ? '1.4' : n} `).replaceAll('-', ' ');
    return [v, words[0].toUpperCase() + words.slice(1)];
  });
}

function field(key, spec) {
  const list = choices(key, spec);
  const sel = el('select', { id: `opt-${key}` });
  if (spec.default === undefined) sel.append(el('option', { value: '', textContent: 'Automatic' }));
  list.forEach(([, text], i) => sel.append(el('option', { value: i, textContent: text })));
  let at = list.findIndex(([v]) => v === options[key]);
  if (at < 0) at = list.findIndex(([v]) => v === spec.default);
  sel.value = at < 0 ? '' : at;
  sel.onchange = () => {
    if (sel.value === '') delete options[key]; else options[key] = list[sel.value][0];
    store.set('options', options);
    updateCost();
  };
  return el('div', {}, el('label', { htmlFor: sel.id, textContent: LABELS[key] }), sel);
}

function showModel() {
  const m = model();
  chosen[kind] = m.id;
  store.set('chosen', chosen);
  $('blurb').textContent = m.blurb;
  const max = maxPhotos();
  $('photos').hidden = !max;
  const trimmed = photos.splice(max);
  trimmed.forEach((p) => URL.revokeObjectURL(p.preview));

  const plain = [], creative = [];
  for (const [k, spec] of Object.entries(endpoint().fields)) (CREATIVE.has(k) ? creative : plain).push(field(k, spec));
  if (m.styles) plain.push(styleField());
  $('options').replaceChildren(...plain);
  $('creative').replaceChildren(...creative);
  $('more').hidden = !creative.length;
  showPhotos();
  updateCost();
}

function styleField() {
  const sel = el('select', { id: 'style' }, el('option', { value: '', textContent: 'Standard' }));
  const fill = () => {
    sel.append(...styles.map((s) => el('option', { value: s.id, textContent: s.name })));
    sel.value = styles.some((s) => s.id === options.style) ? options.style : '';
  };
  if (styles) fill();
  else if (config.configured) api('styles').then((s) => { styles = s; if (sel.isConnected) fill(); }, () => {});
  sel.onchange = () => { options.style = sel.value; store.set('options', options); };
  return el('div', {}, el('label', { htmlFor: 'style', textContent: 'Style' }), sel);
}

function showPhotos() {
  const max = maxPhotos();
  const frames = max && !model().image.images.image_urls;
  $('photo-label').textContent = frames ? (max > 1 ? 'First and last frame (optional)' : 'First frame (optional)') : 'Photos (optional)';
  $('photo-hint').textContent = frames ? 'Your photo becomes the opening shot.' : `Up to ${max} photos to work from.`;
  $('add').hidden = photos.length >= max;
  $('add').firstChild.data = frames && photos.length ? 'Add a last frame' : 'Add a photo';
  $('thumbs').replaceChildren(...photos.map((p, i) => el('div', { className: p.url ? 'thumb' : 'thumb busy' },
    el('img', { src: p.preview, alt: `Photo ${i + 1}` }),
    Object.assign(el('button', { type: 'button', onclick: () => {
      URL.revokeObjectURL(p.preview);
      photos = photos.filter((x) => x !== p);
      showModel();
    } }), { ariaLabel: `Remove photo ${i + 1}` }))));
  $('go').disabled = photos.some((p) => !p.url);
}

/** Shrinks to 2048px JPEG, which also strips location data from phone photos. */
async function shrink(file) {
  const bmp = await createImageBitmap(file).catch(() => { throw new Error('That photo could not be opened. Try a JPEG or PNG.'); });
  const k = Math.min(1, 2048 / Math.max(bmp.width, bmp.height));
  const c = el('canvas', { width: Math.round(bmp.width * k), height: Math.round(bmp.height * k) });
  const g = c.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, c.width, c.height);
  g.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('That photo could not be read.'))), 'image/jpeg', 0.9));
}

async function addPhotos(files) {
  $('error').textContent = '';
  const added = [...files].slice(0, maxPhotos() - photos.length).map((file) => ({ file, preview: URL.createObjectURL(file) }));
  photos.push(...added);
  showModel();
  await Promise.all(added.map(async (p) => {
    try {
      p.url = (await api('upload', { method: 'POST', body: await shrink(p.file), type: 'image/jpeg' })).url;
    } catch (e) {
      photos = photos.filter((x) => x !== p);
      $('error').textContent = e.message;
    }
  }));
  showModel();
}

function payload(prompt) {
  const fields = endpoint().fields;
  const picked = Object.fromEntries(Object.entries(fields).map(([k, spec]) => {
    const valid = choices(k, spec).some(([v]) => v === options[k]);
    return [k, valid ? options[k] : spec.default];
  }).filter(([, v]) => v !== undefined));
  return { model: model().id, prompt, options: picked, images: photos.map((p) => p.url), style: model().styles ? options.style : undefined };
}

// Estimates depend on the settings, not the wording, so a stand-in prompt is enough.
function updateCost() {
  clearTimeout(costTimer);
  const run = ++costRun;
  estimate = null;
  $('cost').textContent = '';
  if (!config.configured || $('lock').open || photos.some((p) => !p.url)) return;
  costTimer = setTimeout(async () => {
    try {
      const r = await api('estimate', { method: 'POST', body: payload('A quiet street at dusk') });
      if (run !== costRun) return;
      const n = Number(r.usd);
      if (r.usd !== null && Number.isFinite(n)) estimate = n;
      $('cost').textContent = r.usd !== null && Number.isFinite(n) ? `About $${n.toFixed(n < 0.1 ? 3 : 2)}` : r.note || '';
    } catch { /* the estimate is only a convenience */ }
  }, 400);
}

async function generate(e) {
  e.preventDefault();
  $('error').textContent = '';
  const prompt = $('prompt').value.trim();
  if (!prompt) { $('error').textContent = 'Describe what you want first.'; $('prompt').focus(); return; }
  const body = payload(prompt);
  const cost = estimate;
  const same = JSON.stringify(body);
  if (pendingKey?.same !== same) pendingKey = { same, key: uuid() };
  $('go').disabled = true;
  $('go').textContent = 'Sending';
  try {
    const r = await api('generate', { method: 'POST', body: { ...body, key: pendingKey.key } });
    pendingKey = null;
    const job = { id: r.id, status: r.status, kind, model: body.model, name: model().name, prompt, cost, at: Date.now() };
    jobs.unshift(job);
    saveJobs();
    showJobs();
    follow(job);
    if (cost === null) { // tapped before the estimate arrived
      api('estimate', { method: 'POST', body }).then((e) => {
        const n = Number(e.usd);
        if (e.usd !== null && Number.isFinite(n)) { job.cost = n; saveJobs(); drawBoard(); }
      }, () => {});
    }
    if (matchMedia('(max-width: 820px)').matches) $('h-work').scrollIntoView();
  } catch (err) {
    // A clear refusal means nothing was started; only unclear failures keep the key.
    if (err.status >= 400 && err.status < 500) pendingKey = null;
    $('error').textContent = err.message;
  } finally {
    $('go').textContent = 'Generate';
    $('go').disabled = photos.some((p) => !p.url);
  }
}

// crypto.randomUUID is missing on plain http, which is how phones reach this over Wi-Fi.
function uuid() {
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 15) | 64;
  b[8] = (b[8] & 63) | 128;
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return [h.slice(0, 8), h.slice(8, 12), h.slice(12, 16), h.slice(16, 20), h.slice(20)].join('-');
}

/* ---------- gallery ---------- */

const saveJobs = () => { jobs = jobs.slice(0, 200); store.set('jobs', jobs); };
const following = new Set();

async function follow(job) {
  if (following.has(job.id)) return;
  following.add(job.id);
  let wait = 2000;
  while (jobs.includes(job) && !DONE.includes(job.status)) {
    await new Promise((r) => setTimeout(r, wait + Math.random() * 500));
    wait = Math.min(wait * 1.5, 10000);
    try {
      const r = await api(`requests/${job.id}`);
      const changed = r.status !== job.status;
      Object.assign(job, r);
      if (changed) { saveJobs(); drawJob(job); }
    } catch (e) {
      if (e.status === 404) {
        Object.assign(job, { status: 'failed', error: 'Higgsfield no longer has this one.' });
        saveJobs();
        drawJob(job);
      } else if (e.status === 401) break; // picked up again after unlocking
    }
  }
  following.delete(job.id);
}

const stage = (j) => ({ queued: 'wait', completed: 'done', failed: 'fail', nsfw: 'fail', canceled: 'off' }[j.status] || 'make');
function elapsed(job) {
  const s = Math.max(0, Math.floor((Date.now() - job.at) / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
setInterval(() => {
  for (const c of document.querySelectorAll('.clock')) {
    const job = jobs.find((j) => j.id === c.closest('.card').dataset.id);
    if (job) c.textContent = elapsed(job);
  }
}, 1000);

function drawBoard() {
  const n = { wait: 0, make: 0, done: 0, fail: 0, off: 0 };
  let cost = 0;
  for (const j of jobs) {
    n[stage(j)]++;
    if (j.status === 'completed') cost += j.cost || 0; // only finished work is charged
  }
  for (const k of ['wait', 'make', 'done', 'fail']) {
    $(`n-${k}`).textContent = n[k];
    $(`n-${k}`).parentNode.classList.toggle('on', n[k] > 0);
  }
  $('n-cost').textContent = `$${cost.toFixed(2)}`;
  const shown = filter === 'all' ? jobs.length : jobs.filter((j) => j.kind === filter).length;
  $('empty').hidden = jobs.length > 0;
  $('none').hidden = !jobs.length || shown > 0;
  $('grid').dataset.filter = filter;
}

function card(job) {
  let media;
  const expired = job.expires && Date.parse(job.expires) < Date.now();
  if (job.status === 'completed' && job.urls?.length && !expired) {
    media = el('div', { className: job.urls.length > 1 ? 'media many' : 'media' }, ...job.urls.map((src) => (job.kind === 'video'
      ? el('video', { src, controls: true, loop: true, playsInline: true, preload: 'metadata' })
      : el('a', { href: src, target: '_blank', rel: 'noopener' }, el('img', { src, alt: job.prompt, loading: 'lazy' })))));
  } else {
    const live = !DONE.includes(job.status);
    const text = expired ? 'Deleted by Higgsfield after its storage period.'
      : { queued: 'Waiting in line', in_progress: 'Making it now', canceled: 'Canceled. You were not charged.',
          nsfw: 'Blocked by Higgsfield’s content filter. You were not charged.',
          completed: 'Finished, but Higgsfield sent no file.',
          failed: `${job.error || 'It did not work.'}` }[job.status] || 'Working';
    media = el('div', { className: 'media' }, el('div', { className: live ? 'wait live' : 'wait' },
      el('strong', { textContent: text }), ...(live ? [el('span', { className: 'clock', textContent: elapsed(job) })] : [])));
    if (live) media.firstChild.firstChild.after(el('i'));
  }
  const acts = el('div', { className: 'acts' });
  const act = (textContent, onclick) => acts.append(el('button', { type: 'button', textContent, onclick }));
  if (job.status === 'completed' && !expired) {
    job.urls?.forEach((u, i) => acts.append(el('a', {
      href: u, target: '_blank', rel: 'noopener', textContent: job.urls.length > 1 ? `Save ${i + 1}` : 'Save',
      onclick: (e) => { e.preventDefault(); save(u, job, e.currentTarget); },
    })));
  }
  act('Use again', () => {
    $('prompt').value = job.prompt;
    store.set('prompt', job.prompt);
    if (config.models.some((m) => m.id === job.model)) { chosen[job.kind] = job.model; setKind(job.kind); }
    $('prompt').focus();
  });
  if (job.status === 'queued') {
    act('Cancel', async (e) => {
      const b = e.target;
      b.disabled = true;
      try {
        await api(`requests/${job.id}/cancel`, { method: 'POST' });
        job.status = 'canceled';
        saveJobs();
        drawJob(job);
      } catch { b.textContent = 'Already started'; }
    });
  }
  if (DONE.includes(job.status)) act('Remove', () => { jobs = jobs.filter((j) => j !== job); saveJobs(); showJobs(); });
  const when = new Date(job.at).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  const n = el('article', { className: 'card' }, media, el('p', { textContent: job.prompt }), el('small', { textContent: `${job.name}, ${when}` }), acts);
  n.dataset.id = job.id;
  n.dataset.type = job.kind;
  n.dataset.state = stage(job);
  return n;
}

// Redraws one card only, so a video playing in another card keeps playing.
function drawJob(job) {
  for (const n of $('grid').children) if (n.dataset.id === job.id) n.replaceWith(card(job));
  drawBoard();
}
function showJobs() {
  const have = new Map([...$('grid').children].map((n) => [n.dataset.id, n]));
  const keep = new Set(jobs.map((j) => j.id));
  for (const [id, n] of have) if (!keep.has(id)) n.remove();
  for (const j of [...jobs].reverse()) if (!have.has(j.id)) $('grid').prepend(card(j));
  drawBoard();
}

async function save(url, job, link) {
  const label = link.textContent;
  link.textContent = 'Saving';
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error();
    const href = URL.createObjectURL(await res.blob());
    const ext = new URL(url).pathname.match(/\.(\w{2,4})$/)?.[1] || (job.kind === 'video' ? 'mp4' : 'jpg');
    el('a', { href, download: `studio-${job.id.slice(0, 8)}.${ext}` }).click();
    setTimeout(() => URL.revokeObjectURL(href), 60000);
    link.textContent = label;
  } catch {
    // The file host may block direct downloads. iPhones block pop-ups opened after a wait,
    // so let the next tap open the file as an ordinary link.
    link.onclick = null;
    link.textContent = 'Open file to save';
  }
}

/* ---------- start ---------- */

function showLock() { if (!$('lock').open) $('lock').showModal(); }

function begin() {
  setKind(kind);
  jobs.filter((j) => !DONE.includes(j.status)).forEach(follow);
}

$('lock').addEventListener('cancel', (e) => e.preventDefault());
$('unlock').onsubmit = async (e) => {
  e.preventDefault();
  passcode = $('passcode').value;
  $('lock-error').textContent = '';
  try {
    await api('unlock', { method: 'POST' });
    store.set('passcode', passcode);
    $('lock').close();
    begin();
  } catch (err) { $('lock-error').textContent = err.message; }
};
$('composer').onsubmit = generate;
$('model').onchange = showModel;
$('file').onchange = (e) => { const f = [...e.target.files]; e.target.value = ''; addPhotos(f); };
$('prompt').value = store.get('prompt', '');
$('prompt').oninput = () => store.set('prompt', $('prompt').value);
for (const b of document.querySelectorAll('[data-kind]')) b.onclick = () => setKind(b.dataset.kind);
for (const b of document.querySelectorAll('[data-filter]')) {
  b.onclick = () => {
    filter = b.dataset.filter;
    for (const x of document.querySelectorAll('nav button')) x.setAttribute('aria-pressed', x === b);
    drawBoard();
  };
}

showJobs();
try {
  config = await api('config');
  $('link').textContent = config.configured ? 'Key added' : 'No key yet';
  $('link').className = config.configured ? 'ok' : 'no';
  if (!config.configured) $('error').textContent = 'No Higgsfield key yet. Add it to the server to start generating.';
  if (config.locked) {
    // Checks the saved passcode; a wrong one opens the lock screen.
    await api('unlock', { method: 'POST' });
  }
  begin();
} catch (e) {
  if (config.models.length) setKind(kind);
  if (!$('lock').open) $('error').textContent = e.message;
}
