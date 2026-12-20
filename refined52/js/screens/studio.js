// Scripture sharing studio: turn a verse into an image (portrait, square or landscape) with photo, texture
// or plain backgrounds. Drawn on a canvas in the browser; nothing is uploaded. The verse text is passed in
// exactly as it appears in the translation shown, with its reference and translation name.
import { BRAND } from '../config.js';
import { HEROES } from '../core/daily.js';
import { esc, icon, sheet, sheetHead, toast, paintIcons } from '../core/ui.js';

const SIZES = { portrait: [1080, 1350], square: [1080, 1080], story: [1080, 1920], landscape: [1600, 900] };
const BGS = [
  { id: 'sunrise', name: 'Sunrise', photo: 'sunrise.webp' }, { id: 'lake', name: 'Mountains', photo: 'lake.webp' }, { id: 'valley', name: 'Forest', photo: 'valley.webp' },
  { id: 'summit', name: 'Summit', photo: 'summit.webp' }, { id: 'forge', name: 'Refining fire', photo: 'forge.webp' },
  { id: 'forest', name: 'Deep forest', grad: ['#244D39', '#101915'] }, { id: 'copper', name: 'Copper', grad: ['#D4793C', '#713D49'] },
  { id: 'linen', name: 'Linen', grad: ['#F1EDE3', '#E2D7C2'], dark: true }, { id: 'slate', name: 'Slate', grad: ['#526C87', '#18222D'] },
];
const FONTS = { serif: '"Source Serif 4", Georgia, serif', sans: '-apple-system, "Inter", "Segoe UI", sans-serif' };

const imgCache = {};
const loadImg = (src) => imgCache[src] ||= new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });

function wrap(g, text, maxW) {
  const words = text.split(/\s+/); const lines = []; let line = '';
  for (const w of words) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; }
  if (line) lines.push(line); return lines;
}

async function draw(cv, o) {
  const [W, H] = SIZES[o.size]; cv.width = W; cv.height = H; const g = cv.getContext('2d');
  const bg = BGS.find((b) => b.id === o.bg) || BGS[0];
  if (bg.photo) {
    try {
      const im = await loadImg('assets/hero/' + bg.photo); const s = Math.max(W / im.width, H / im.height);
      g.drawImage(im, (W - im.width * s) / 2, (H - im.height * s) / 2, im.width * s, im.height * s);
    } catch { g.fillStyle = '#101915'; g.fillRect(0, 0, W, H); }
    const sh = g.createLinearGradient(0, 0, 0, H); sh.addColorStop(0, 'rgba(10,16,13,.35)'); sh.addColorStop(1, 'rgba(10,16,13,.8)'); g.fillStyle = sh; g.fillRect(0, 0, W, H);
  } else {
    const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, bg.grad[0]); gr.addColorStop(1, bg.grad[1]); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  }
  const ink = bg.dark ? '#17231C' : '#F7F3EA', sub = bg.dark ? 'rgba(23,35,28,.7)' : 'rgba(247,243,234,.8)', accent = bg.dark ? '#B05A22' : '#E6A15F';
  const pad = W * 0.1, maxW = W - pad * 2;
  let fs = Math.round(W * (o.text.length > 260 ? 0.042 : o.text.length > 160 ? 0.05 : 0.06));
  g.font = `${o.font === 'serif' ? '400' : '600'} ${fs}px ${FONTS[o.font]}`;
  let lines = wrap(g, '“' + o.text + '”', maxW);
  while (lines.length * fs * 1.4 > H * 0.62 && fs > 26) { fs -= 2; g.font = `${o.font === 'serif' ? '400' : '600'} ${fs}px ${FONTS[o.font]}`; lines = wrap(g, '“' + o.text + '”', maxW); }
  const lh = fs * 1.4, block = lines.length * lh + fs * 2.2;
  let y = o.place === 'top' ? H * 0.16 : o.place === 'bottom' ? H - block - H * 0.14 : (H - block) / 2;
  g.textAlign = o.align === 'left' ? 'left' : 'center'; const x = o.align === 'left' ? pad : W / 2;
  g.fillStyle = ink; g.shadowColor = bg.photo ? 'rgba(0,0,0,.45)' : 'transparent'; g.shadowBlur = bg.photo ? 18 : 0;
  for (const l of lines) { y += lh; g.fillText(l, x, y); }
  g.shadowBlur = 0; y += fs * 1.3;
  g.font = `700 ${Math.round(fs * 0.62)}px ${FONTS.sans}`; g.fillStyle = accent; g.fillText(`${o.ref} (${o.tr})`, x, y);
  g.font = `700 ${Math.round(W * 0.022)}px ${FONTS.sans}`; g.fillStyle = sub; g.textAlign = 'center';
  g.fillText(BRAND.program.split('').join(' '), W / 2, H - H * 0.045);
}

// open the studio for a verse: {text, ref, tr}
export function openStudio({ text, ref, tr = 'WEB' }) {
  const o = { text, ref, tr, size: 'portrait', bg: 'sunrise', font: 'serif', place: 'center', align: 'center' };
  const seg = (k, opts) => `<div class="seg" data-k="${k}">${opts.map(([v, l]) => `<button type="button" data-v="${v}" aria-pressed="${o[k] === v}">${l}</button>`).join('')}</div>`;
  const s = sheet(`${sheetHead('Scripture image', ref)}
    <canvas id="stCv" style="width:100%;max-height:46vh;object-fit:contain;border-radius:14px;background:var(--card);display:block" aria-label="Preview of the Scripture image"></canvas>
    <div class="label" style="margin-top:14px">Background</div>
    <div class="chips" id="stBg">${BGS.map((b) => `<button class="chip" type="button" data-bg="${b.id}" aria-pressed="${o.bg === b.id}">${esc(b.name)}</button>`).join('')}</div>
    <div class="label" style="margin-top:12px">Format</div>${seg('size', [['portrait', 'Portrait'], ['square', 'Square'], ['story', 'Story'], ['landscape', 'Wide']])}
    <div class="label" style="margin-top:12px">Type and placement</div>${seg('font', [['serif', 'Serif'], ['sans', 'Sans']])}
    <div style="margin-top:6px">${seg('place', [['top', 'Top'], ['center', 'Middle'], ['bottom', 'Bottom']])}</div>
    <div style="margin-top:6px">${seg('align', [['center', 'Centered'], ['left', 'Left']])}</div>
    <div class="row-btns" style="margin-top:16px"><button class="btn primary" type="button" id="stSave">${icon('download')} Save image</button><button class="btn" type="button" id="stShare">${icon('share-2')} Share</button></div>
    <p class="faint" style="margin-top:10px">Photos: see credits in Profile → About. Scripture: ${esc(tr)}.</p>`, { label: 'Scripture image' });
  const cv = s.el.querySelector('#stCv'); const redraw = () => draw(cv, o);
  redraw();
  s.el.querySelector('#stBg').onclick = (e) => { const b = e.target.closest('[data-bg]'); if (!b) return; o.bg = b.dataset.bg; s.el.querySelectorAll('#stBg [data-bg]').forEach((x) => x.setAttribute('aria-pressed', x === b)); redraw(); };
  s.el.querySelectorAll('.seg').forEach((sg) => sg.onclick = (e) => { const b = e.target.closest('[data-v]'); if (!b) return; o[sg.dataset.k] = b.dataset.v; sg.querySelectorAll('[data-v]').forEach((x) => x.setAttribute('aria-pressed', x === b)); redraw(); });
  const blob = () => new Promise((r) => cv.toBlob(r, 'image/png'));
  const name = `REFINED52-${ref.replace(/[^A-Za-z0-9]+/g, '-')}.png`;
  s.el.querySelector('#stSave').onclick = async () => { const b = await blob(); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast('Image saved'); };
  s.el.querySelector('#stShare').onclick = async () => {
    const b = await blob(); const file = new File([b], name, { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: ref }); } catch { /* cancelled */ } }
    else { s.el.querySelector('#stSave').click(); }
  };
  paintIcons(s.el);
}
