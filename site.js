const calm = matchMedia('(prefers-reduced-motion: reduce)');
const main = document.querySelector('main'), last = document.querySelector('.last');
const grid = document.querySelector('.grid'), kinds = document.querySelector('.kinds'), nav = document.querySelector('.dots');
const make = (tag, text) => { const e = document.createElement(tag); if (text) e.textContent = text; return e; };
const day = (t, month) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month, year: 'numeric' });

// Every project on the page. Its picture in the grid, its dot and its category are made from its own part of the page,
// so a new project only has to be added once.
const projects = [...document.querySelectorAll('article')].map(el => {
  const name = el.querySelector('h2').textContent, kind = el.querySelector('.kind').textContent.split(' ').pop();
  const shot = el.querySelector('.shot'), tile = make('li'), a = make('a'), img = make('img'), about = make('small');
  a.href = '#' + el.id;
  img.src = shot.getAttribute('src'); img.alt = ''; img.width = shot.width; img.height = shot.height;
  a.append(img, make('b', name), about);
  tile.append(a);
  tile.style.viewTransitionName = 'tile-' + el.id;
  return { el, name, kind, tile, about };
});

// The page dots: one for each page, the lit one is where you are
let pages = [];
function dots() {
  pages = [...document.querySelectorAll('.hero, .projects, article:not([hidden]), .last')];
  nav.replaceChildren(...pages.map(p => {
    const a = make('a');
    a.href = '#' + p.id;
    a.append(make('span', p.matches('.hero') ? 'Start' : p.matches('.last') ? 'Support' : p.querySelector('h2').textContent));
    return a;
  }));
  mark();
}
function mark() {
  let now = 0;
  pages.forEach((p, i) => { if (p.getBoundingClientRect().top <= innerHeight * .45) now = i; });
  [...nav.children].forEach((a, i) => i === now ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
}
addEventListener('scroll', mark, { passive: true });
addEventListener('resize', mark);

// Newest release first, in the grid and down the page, in every category
let shown = 'All';
function arrange() {
  projects.sort((a, b) => new Date(b.el.dataset.released) - new Date(a.el.dataset.released));
  for (const p of projects) {
    p.about.textContent = `${p.kind}, ${day(p.el.dataset.released, 'short')}`;
    p.el.hidden = p.tile.hidden = shown !== 'All' && p.kind !== shown;
    grid.append(p.tile);
    main.insertBefore(p.el, last);
  }
  dots();
}

// The categories: All, then each kind there is
const plural = k => k + 's';
for (const kind of ['All', ...new Set(projects.map(p => p.kind).sort())]) {
  const b = make('button');
  b.type = 'button';
  b.className = 'button';
  b.append(make('span', kind === 'All' ? kind : plural(kind)));
  b.setAttribute('aria-pressed', kind === shown);
  b.addEventListener('click', () => {
    if (kind === shown) return;
    if (shown === 'All') grid.style.minHeight = grid.offsetHeight + 'px';   // the page keeps its height, so nothing jumps
    shown = kind;
    for (const o of kinds.children) o.setAttribute('aria-pressed', o === b);
    if (document.startViewTransition && !calm.matches) document.startViewTransition(arrange); else arrange();
  });
  kinds.append(b);
}
addEventListener('resize', () => { grid.style.minHeight = ''; });
arrange();

// Each project's version, date, download link and count come from its GitHub releases,
// so a new release shows here by itself and moves its project to the front.
// They are kept for ten minutes, as GitHub only answers so often. Without GitHub, the page keeps what is written in it.
async function releases(repo) {
  const key = 'releases-' + repo;
  try { const kept = JSON.parse(localStorage.getItem(key)); if (kept && Date.now() - kept.at < 6e5) return kept.list; } catch {}
  const r = await fetch(`https://api.github.com/repos/rodingley/${repo}/releases?per_page=100`);
  if (!r.ok) throw r.status;
  const list = (await r.json()).filter(x => !x.draft && !x.prerelease)
    .map(x => ({ tag: x.tag_name, at: x.published_at, files: x.assets.map(f => ({ name: f.name, url: f.browser_download_url, n: f.download_count })) }))
    .sort((a, b) => new Date(b.at) - new Date(a.at));
  try { localStorage.setItem(key, JSON.stringify({ at: Date.now(), list })); } catch {}
  return list;
}
Promise.all(projects.map(async ({ el }) => {
  try {
    const list = await releases(el.dataset.repo), top = list[0];
    if (!top) return;
    el.dataset.released = top.at;
    el.querySelector('[data-version]').textContent = top.tag.replace(/^v/, '');
    el.querySelector('[data-date]').textContent = day(top.at, 'long');
    for (const a of el.querySelectorAll('[data-file]')) {
      const file = top.files.find(f => new RegExp(a.dataset.file, 'i').test(f.name));
      if (file) a.href = file.url;
    }
    const n = list.flatMap(r => r.files).reduce((sum, f) => sum + f.n, 0);
    el.querySelector('[data-downloads]').textContent = n.toLocaleString('en-GB');
    el.querySelector('.live').hidden = !n;
  } catch {}
})).then(() => {
  // whoever is already reading a project stays on it if the order changes
  const here = pages.find(p => p.getBoundingClientRect().bottom > innerHeight * .45), was = here.getBoundingClientRect().top;
  arrange();
  const moved = here.getBoundingClientRect().top - was;
  if (Math.abs(moved) > 1) scrollBy({ top: moved, behavior: 'instant' });
});

// A link straight to a project: the order can change after the page has gone there
if (location.hash && document.getElementById(location.hash.slice(1))) document.getElementById(location.hash.slice(1)).scrollIntoView({ behavior: 'instant' });
