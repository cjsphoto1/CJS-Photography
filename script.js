/* ============================================================
   SAMPLE CONTENT (shown until your Google Sheet is connected)
   Once config.js has a SHEET_ID, the text, services and portfolio
   all come from your Google Sheet and Drive folders instead.
   ============================================================ */
const U = id => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1400&q=80`;
const SAMPLE = {
  'product-auto': { label: 'Product / Auto', photos: [U('photo-1496337589254-7e19d01cec44'), U('photo-1492144534655-ae79c964c9d7'), U('photo-1441986300917-64674bd600d8')] },
  'headshots': { label: 'Headshots', photos: [U('photo-1472099645785-5658abf4ff4e'), U('photo-1500648767791-00dcc994a43e'), U('photo-1531746020798-e6953c6e8e04')] },
  'couples-families': { label: 'Couples / Families', photos: [U('photo-1519741497674-611481863552'), U('photo-1511895426328-dc8714191300')] },
  'seniors': { label: 'Seniors', photos: [U('photo-1523580846011-d3a5bc25702b'), U('photo-1494790108377-be9c29b29330'), U('photo-1529626455594-4ff0802cfb7e')] }
};
const PATTERN = ['tall', '', 'wide', '', '', 'tall', '', ''];
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

let GROUPS = {}, PHOTOS = [], items = [];
for (const [k, g] of Object.entries(SAMPLE))
  GROUPS[k] = { label: g.label, cover: g.photos[0], photos: g.photos.map(p => ({ src: p, thumb: p })) };

/* ---------- Portfolio rendering (groups interleaved in "All") ---------- */
const grid = $('#grid');
function renderPortfolio() {
  PHOTOS = [];
  const max = Math.max(0, ...Object.values(GROUPS).map(g => g.photos.length));
  for (let i = 0; i < max; i++)
    for (const [cat, g] of Object.entries(GROUPS))
      if (g.photos[i]) PHOTOS.push({ ...g.photos[i], cat, alt: `${g.label} ${i + 1}` });
  grid.innerHTML = PHOTOS.length ? '' : '<p class="empty">Photos coming soon.</p>';
  PHOTOS.forEach((p, i) => {
    const b = document.createElement('button');
    b.className = `item ${PATTERN[i % PATTERN.length]}`;
    b.dataset.cat = p.cat; b.dataset.i = i;
    b.setAttribute('aria-label', `Open photo: ${p.alt}`);
    b.innerHTML = `<img src="${esc(p.thumb)}" alt="${esc(p.alt)}" loading="lazy"><span>${esc(GROUPS[p.cat].label)}</span>`;
    grid.appendChild(b);
  });
  items = $$('.item');
  $('#filters').innerHTML = '<button class="active" data-filter="all">All</button>' +
    Object.entries(GROUPS).map(([k, g]) => `<button data-filter="${k}">${esc(g.label)}</button>`).join('');
  $('#tiles').innerHTML = Object.entries(GROUPS).map(([k, g]) =>
    `<a class="tile" href="#portfolio" data-filter="${k}" style="background-image:url('${esc(g.cover || '')}')"><span>${esc(g.label)}</span></a>`).join('');
}
renderPortfolio();

/* ---------- Filtering ---------- */
function applyFilter(f) {
  $$('#filters button').forEach(x => x.classList.toggle('active', x.dataset.filter === f));
  items.forEach(it => {
    const show = f === 'all' || it.dataset.cat === f;
    clearTimeout(it._t);
    if (show) {
      it.hidden = false;
      requestAnimationFrame(() => requestAnimationFrame(() => it.classList.remove('hide')));
    } else {
      it.classList.add('hide');
      it._t = setTimeout(() => (it.hidden = true), 350);
    }
  });
}
$('#filters').addEventListener('click', e => { const b = e.target.closest('button'); if (b) applyFilter(b.dataset.filter); });
$('#tiles').addEventListener('click', e => { const t = e.target.closest('.tile'); if (t) applyFilter(t.dataset.filter); });

/* ---------- Lightbox ---------- */
const lb = $('#lightbox'), lbImg = $('#lbImg'), lbCap = $('#lbCap');
let current = 0, list = [];
const visible = () => items.filter(it => !it.hidden && !it.classList.contains('hide'));
function show(i) {
  current = (i + list.length) % list.length;
  const p = PHOTOS[list[current].dataset.i];
  lbImg.style.opacity = 0;
  setTimeout(() => { lbImg.src = p.src; lbImg.alt = p.alt; lbCap.textContent = p.alt; lbImg.style.opacity = 1; }, 150);
}
function openLb(it) {
  list = visible();
  show(list.indexOf(it));
  lb.classList.add('open'); lb.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  $('#lbClose').focus();
}
function closeLb() {
  lb.classList.remove('open'); lb.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}
grid.addEventListener('click', e => { const it = e.target.closest('.item'); if (it) openLb(it); });
$('#lbClose').onclick = closeLb;
$('#lbPrev').onclick = () => show(current - 1);
$('#lbNext').onclick = () => show(current + 1);
lb.addEventListener('click', e => { if (e.target === lb) closeLb(); });
document.addEventListener('keydown', e => {
  if (!lb.classList.contains('open')) return;
  if (e.key === 'Escape') closeLb();
  if (e.key === 'ArrowLeft') show(current - 1);
  if (e.key === 'ArrowRight') show(current + 1);
});
let tx = 0;
lb.addEventListener('touchstart', e => (tx = e.touches[0].clientX), { passive: true });
lb.addEventListener('touchend', e => {
  const d = e.changedTouches[0].clientX - tx;
  if (Math.abs(d) > 50) show(current + (d < 0 ? 1 : -1));
});

/* ---------- Nav ---------- */
const nav = $('#nav'), toggle = $('#navToggle'), links = $('#navLinks');
const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 40);
onScroll(); window.addEventListener('scroll', onScroll, { passive: true });
toggle.onclick = () => {
  const open = links.classList.toggle('open');
  toggle.setAttribute('aria-expanded', open);
};
links.addEventListener('click', e => {
  if (e.target.tagName === 'A') { links.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); }
});

/* ---------- Scroll reveal ---------- */
const io = new IntersectionObserver(entries => {
  entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
}, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
$$('.reveal').forEach(el => io.observe(el));

/* ---------- Service buttons pre-select the form ---------- */
document.addEventListener('click', e => {
  const btn = e.target.closest('[data-package]');
  if (!btn) return;
  $('#sessionType').value = btn.dataset.package;
  location.hash = 'contact';
  setTimeout(() => $('input[name=name]').focus({ preventScroll: true }), 500);
});

/* ---------- Tabs (hash routing): #home #portfolio #services ---------- */
const VIEWS = ['home', 'portfolio', 'services'];
function route() {
  const id = location.hash.slice(1) || 'home';
  const view = VIEWS.includes(id) ? id : 'home';
  $$('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + view));
  $$('.nav-links a[data-view]').forEach(a => a.classList.toggle('current', a.dataset.view === view));
  const target = !VIEWS.includes(id) && document.getElementById(id);
  target ? target.scrollIntoView() : window.scrollTo(0, 0);
}
window.addEventListener('hashchange', route);
route();

/* ---------- Contact form (Web3Forms) ---------- */
const form = $('#form'), status = $('#status'), submitBtn = $('#submitBtn');
form.addEventListener('submit', async e => {
  e.preventDefault();
  status.className = 'status';
  if (!form.checkValidity()) { form.reportValidity(); return; }
  if (form.access_key.value === 'YOUR_WEB3FORMS_ACCESS_KEY') {
    status.textContent = 'Form not connected yet: add your Web3Forms access key in index.html.';
    status.classList.add('err'); return;
  }
  submitBtn.disabled = true; submitBtn.textContent = 'Sending...';
  try {
    const res = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(form)))
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.message);
    status.textContent = "Inquiry sent. Thanks, I'll be in touch soon.";
    status.classList.add('ok'); form.reset();
  } catch (err) {
    status.textContent = 'Could not send. Please try again or email connorstewart@cjsphotohub.com.';
    status.classList.add('err');
  } finally {
    submitBtn.disabled = false; submitBtn.textContent = 'Send inquiry';
  }
});

$('#year').textContent = new Date().getFullYear();

/* ============================================================
   GOOGLE SHEET + DRIVE CONTENT
   ============================================================ */
const SHEET_ID = (typeof CONFIG !== 'undefined' && CONFIG.SHEET_ID) || '';
const pick = (s, re) => { s = (s || '').trim(); const m = s.match(re) || s.match(/[?&]id=([\w-]+)/); return m ? m[1] : (/^[\w-]{15,}$/.test(s) ? s : ''); };
const folderId = s => pick(s, /folders\/([\w-]+)/);
const fileId = s => pick(s, /\/d\/([\w-]+)/);
const driveImg = (id, w) => `https://lh3.googleusercontent.com/d/${id}=w${w}`;

function parseCSV(t) {
  const rows = []; let r = [], f = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === ',') { r.push(f); f = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; r.push(f); f = ''; rows.push(r); r = []; }
    else f += c;
  }
  if (f || r.length) { r.push(f); rows.push(r); }
  return rows;
}
async function readTab(name) {
  const res = await fetch(`https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(name)}`);
  if (!res.ok) throw new Error('Could not read tab ' + name);
  const rows = parseCSV(await res.text());
  const head = rows.shift().map(h => h.trim().toLowerCase());
  return rows.filter(r => r.some(c => c.trim())).map(r => Object.fromEntries(head.map((h, i) => [h, (r[i] || '').trim()])));
}
async function listFolder(id, key) {
  let files = [], tok = '';
  do {
    const q = encodeURIComponent(`'${id}' in parents and mimeType contains 'image/' and trashed=false`);
    const res = await fetch(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=nextPageToken,files(id,name)&orderBy=name&pageSize=200&key=${key}${tok ? '&pageToken=' + tok : ''}`);
    const d = await res.json();
    if (d.error) throw new Error(d.error.message);
    files = files.concat(d.files || []); tok = d.nextPageToken;
  } while (tok);
  return files;
}

function applySettings(s) {
  if (s.tagline) $('#heroTag').textContent = s.tagline;
  if (s.heading) $('#aboutHeading').textContent = s.heading;
  const paras = [1, 2, 3].map(n => s['about paragraph ' + n]).filter(Boolean);
  if (paras.length) $('#aboutText').replaceChildren(...paras.map(t => { const p = document.createElement('p'); p.textContent = t; return p; }));
  const hero = fileId(s['hero photo']); if (hero) $('.hero-bg').style.backgroundImage = `url('${driveImg(hero, 2000)}')`;
  const me = fileId(s['about photo']); if (me) $('#aboutImg').src = driveImg(me, 900);
  if (s.phone) { $('#phoneLink').href = 'tel:' + s.phone.replace(/[^\d+]/g, ''); $('#phoneLink').textContent = s.phone; }
  if (s.email) { $('#emailLink').href = 'mailto:' + s.email; $('#emailLink').textContent = s.email; }
  if (s['facebook link']) $('#fbLink').href = s['facebook link'];
  if (s['facebook label']) $('#fbLabel').textContent = s['facebook label'];
  if (s['instagram link']) $('#igLink').href = s['instagram link'];
  if (s['instagram label']) $('#igLabel').textContent = s['instagram label'];
  if (s['form access key']) document.querySelector('[name=access_key]').value = s['form access key'];
}

function renderServices(rows) {
  rows = rows.filter(r => r.name && r.show.toLowerCase() !== 'no');
  if (!rows.length) return;
  $('.cards').innerHTML = rows.map((r, i) => `<article class="card"><h3>${esc(r.name)}</h3>
    <div class="price${/^\$?\d/.test(r.price) ? '' : ' quote'}">${esc(r.price)}</div>
    <ul>${r.details.split('\n').filter(d => d.trim()).map(d => `<li>${esc(d.trim())}</li>`).join('')}</ul>
    <button class="btn ${i ? 'btn-line' : 'btn-primary'}" data-package="${esc(r.name)}">${esc(r['button text'] || 'Book This Service')}</button></article>`).join('');
  $('#sessionType').innerHTML = '<option value="">Choose one</option>' + rows.map(r => `<option>${esc(r.name)}</option>`).join('') + '<option>Not sure yet</option>';
}

async function loadPortfolio(rows, key) {
  const out = {};
  await Promise.all(rows.filter(r => r.label && r.show.toLowerCase() !== 'no').map(async r => {
    const id = folderId(r['folder link']); if (!id) return;
    try {
      const files = await listFolder(id, key);
      if (!files.length) return;
      const cover = files.find(f => /cover/i.test(f.name)) || files[Math.floor(files.length / 3)];
      out[r.label] = { label: r.label, cover: driveImg(cover.id, 900), photos: files.map(f => ({ src: driveImg(f.id, 2000), thumb: driveImg(f.id, 900) })) };
    } catch (err) { console.warn('Folder failed: ' + r.label, err); }
  }));
  // keep the order from the Sheet
  const ordered = {};
  rows.forEach((r, i) => { if (out[r.label]) ordered['g' + i] = out[r.label]; });
  if (Object.keys(ordered).length) { GROUPS = ordered; renderPortfolio(); }
}

async function loadFromGoogle() {
  if (!SHEET_ID) return;
  try {
    const [st, pf, sv] = await Promise.all([readTab('Settings'), readTab('Portfolio'), readTab('Services')]);
    const s = {}; st.forEach(r => (s[(r.setting || '').toLowerCase()] = r.value));
    applySettings(s); renderServices(sv);
    if (s['google api key']) await loadPortfolio(pf, s['google api key']);
    else console.warn('No Google API key in the Settings tab, so sample photos are showing.');
  } catch (err) { console.warn('Google content could not load, showing built-in content.', err); }
}
loadFromGoogle();
