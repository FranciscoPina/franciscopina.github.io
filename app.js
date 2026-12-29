// El contenido vive en la carpeta data/. Este archivo solo lo dibuja: no hace falta tocarlo.
{
const $ = id => document.getElementById(id);
const fill = (el, ...kids) => { el.append(...kids.flat(Infinity).filter(Boolean)); return el; };
const h = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; return fill(e, ...kids); };
const href = u => { u = (u || '').trim(); return /^(https?:|mailto:)/i.test(u) ? u : /^[a-z][a-z0-9+.-]*:|^\/\//i.test(u) ? '' : u.replace(/^\/+/, ''); };
const link = (text, u, cls) => { const x = href(u); if (!x) return null; const a = h('a', cls, text); a.href = x; return a; };
// Las fechas pueden ser "2026" o "2026-09-21"
const year = d => String(d || '').slice(0, 4), full = d => /^\d{4}-\d\d-\d\d/.test(d || '');
const day = d => { const [y, m = 1, n = 1] = String(d || '').slice(0, 10).split('-').map(Number); return new Date(y || 1970, m - 1, n); };
const nice = d => full(d) ? day(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : year(d);
// Lo más reciente primero; dentro de un año, lo que no lleva día va después
const byYear = (a, b) => year(b.date) - year(a.date) || full(b.date) - full(a.date) || (full(a.date) ? day(b.date) - day(a.date) : 0);
// Lo que solo tiene año se queda junto al elemento anterior del archivo
const chrono = l => { let k = ''; return l.map(x => [k = full(x.date) ? x.date : k.startsWith(year(x.date)) ? k : year(x.date) + '-12-31', x]).sort((a, b) => a[0] < b[0] ? 1 : a[0] > b[0] ? -1 : 0).map(q => q[1]); };
// "15–18 Dec", "31 Aug – 4 Sep"; con el mes entero y el año si se pide
const span = (x, withYear) => { if (!full(x.date)) return withYear ? year(x.date) : ''; const a = day(x.date), b = full(x.end) ? day(x.end) : a, m = d => { const t = d.toLocaleDateString('en-GB', { month: 'long' }); return withYear ? t : t.slice(0, 3); }, f = d => `${d.getDate()} ${m(d)}`;
  return (+a === +b ? f(a) : a.getMonth() === b.getMonth() ? `${a.getDate()}–${f(b)}` : `${f(a)} – ${f(b)}`) + (withYear ? ` ${b.getFullYear()}` : ''); };
const byYears = l => [...new Set(l.map(x => year(x.date)))].map(y => [y, l.filter(x => year(x.date) === y)]);
const load = async n => { const r = await fetch(`data/${n}.json`, { cache: 'no-cache' }); if (!r.ok) throw Error(n); return r.json(); };

function profile(p, refit) {
  document.title = $('brand').textContent = $('name').textContent = p.name;
  $('role').textContent = p.role || ''; $('tagline').textContent = p.tagline || '';
  const me = $('me'), about = h('button', '', 'About me'); about.type = 'button'; about.setAttribute('aria-controls', 'me'); about.setAttribute('aria-expanded', 'false');
  fill(me, (p.bio || '').split(/\n\s*\n/).map(t => h('p', '', t)));
  about.onclick = () => { me.hidden = !me.hidden; about.setAttribute('aria-expanded', !me.hidden); refit(); if (!me.hidden && !matchMedia('(prefers-reduced-motion: reduce)').matches) me.animate([{ opacity: 0, transform: 'translateY(-8px)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'ease-out' }); };
  fill($('actions'), p.bio && about, link('Research', '#research'), link('Publications', '#publications'), link('Curriculum vitae', p.cv));
  if (href(p.photo)) { const i = h('img'); i.src = href(p.photo); i.alt = `Portrait of ${p.name}`; $('photo').append(i); }
  if (p.contact) $('photo').append(link(p.contact, '#contact', 'bubble'));
  if (p.email) {
    $('mail').append(link(p.email, 'mailto:' + p.email));
    $('copy').onclick = async () => { try { await navigator.clipboard.writeText(p.email); $('copy').textContent = 'Copied'; } catch { $('copy').textContent = 'Copy failed'; } setTimeout(() => $('copy').textContent = 'Copy address', 1800); };
  } else $('copy').remove();
  fill($('links'), (p.links || []).map(l => link(l.label, l.url)));
  const n = $('name'), fit = () => { n.style.fontSize = ''; let z = parseFloat(getComputedStyle(n).fontSize); while (n.scrollWidth > n.clientWidth + 1 && z > 28) n.style.fontSize = (z -= 2) + 'px'; };
  fit(); document.fonts?.ready.then(fit); addEventListener('resize', fit);
}

function paper(p) {
  return h('li', 'paper', h('div', '', h('h3', '', p.title), h('p', 'm', p.authors), h('p', 'm', h('i', '', p.venue || ''), [p.volume, p.pages, year(p.date)].filter(Boolean).map(v => ', ' + v).join('') + '.')),
    h('div', 'acts', p.type && h('span', 'kind', p.type),  link('Journal', p.url), link(/arxiv/.test(p.pdf) ? 'arXiv' : 'PDF', p.pdf), link('Code', p.code)));
}

function talks(items) {
  const t = new Date(); t.setHours(0, 0, 0, 0);
  const next = items.filter(x => full(x.date) && day(full(x.end) ? x.end : x.date) >= t).sort((a, b) => day(a.date) - day(b.date))[0];
  const acts = x => (x.url || x.slides) && h('div', 'acts', link('Event page', x.url), link('Slides', x.slides));
  if (next) fill($('next'), h('div', 'up', h('p', '', `Coming up: ${span(next, true)}`), h('h3', '', next.title || next.event), h('p', '', [next.type, next.title && next.event, next.place].filter(Boolean).join(', ')), acts(next)));
  const gave = items.filter(x => x.type && x !== next), went = items.filter(x => !x.type);
  fill($('talklist'), byYears(gave).map(([y, l]) => h('div', 'year', h('h3', 'n', y), h('ul', '', l.map(x => h('li', /^invited/i.test(x.type) ? 'talk inv' : 'talk', h('div', 'w', span(x)), h('div', 'e', x.title ? `${x.title}, ${x.event}` : x.event), h('div', '', x.place), h('div', 'k', x.type), acts(x)))))));
  if (went.length) fill($('attended').querySelector('ul'), went.map(x => h('li', '', h('b', '', x.event), `${x.place}, ${span(x, true)}`))); else $('attended').remove();
}

const refit = Sims.field($('field'), $('pause'), () => [[$('name'), $('role'), $('tagline'), $('actions'), $('me').hidden ? null : $('me')], [document.querySelector('#photo img')], [document.querySelector('.bubble')], [$('pause')]]);
Promise.all(['profile', 'research', 'publications', 'talks', 'teaching', 'news'].map(load)).then(([p, r, pub, tk, te, nw]) => {
  profile(p, refit); refit();
  $('lead').textContent = r.intro || '';
  // Los temas salen juntos; al pulsar uno se abre su panel, con el texto y la figura
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const topics = (r.items || []).map((x, n) => {
    const b = h('button', '', h('span', 'tt', x.title), h('span', 'more')), panel = h('div', 'panel'); b.type = 'button'; panel.id = `topic-${n + 1}`; panel.hidden = true;
    b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', panel.id);
    const o = { b, panel, open(v) {
      if (v === !panel.hidden) return;
      if (v && !panel.firstChild) { let pic = Sims.figure(x.visual, n + 1, x.caption); if (href(x.image)) { pic = h('img'); pic.src = href(x.image); pic.alt = ''; }
        fill(panel, h('p', 'x', x.text), x.url && h('div', 'acts', link('More about this', x.url)), pic); }
      panel.hidden = !v; b.setAttribute('aria-expanded', v);
      if (v && !still.matches) panel.animate([{ opacity: 0, transform: 'translateY(-14px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'ease-out' });
    } };
    b.onclick = () => { const v = panel.hidden, y = b.getBoundingClientRect().top; topics.forEach(t => t.open(t === o && v)); scrollBy({ top: b.getBoundingClientRect().top - y, behavior: 'instant' }); };
    return o;
  });
  fill($('projects'), topics.map(({ b, panel }) => [h('h3', 'topic', b), panel]));
  $('projects').style.setProperty('--n', topics.length);
  const papers = (pub.items || []).sort(byYear);
  $('publist').style.counterReset = `bib ${papers.length + 1}`; // la más antigua es la [1]
  fill($('publist'), papers.map(x => paper(x)));
  const ts = chrono(tk.items || []), ns = (nw.items || []).sort(byYear); talks(ts);
  const rows = l => (l || []).map(x => h('li', '', h('b', '', x.name), x.when));
  fill($('courses'), rows(te.courses)); fill($('theses'), rows(te.theses));
  fill($('newslist'), ns.map(x => h('li', '', h('b', '', x.text), nice(x.date), link('More', x.url) && h('div', 'acts', link('More', x.url)))));
  for (const [id, has] of [['research', r.items?.length], ['publications', papers.length], ['talks', ts.length], ['teaching', te.courses?.length || te.theses?.length], ['news', ns.length]])
    if (!has) { $(id).remove(); document.querySelectorAll(`a[href="#${id}"]`).forEach(a => a.remove()); }
}).catch(e => { console.error(e); $('tagline').textContent = 'The content could not be loaded. Check the files in the data folder, then reload.'; });
}
