// Which page you are on, for the dots
{
  const dots = [...document.querySelectorAll('.dots a')];
  const pages = dots.map(a => document.querySelector(a.hash));
  const mark = () => {
    const y = innerHeight * .45;
    let now = 0;
    pages.forEach((p, i) => { if (p.getBoundingClientRect().top <= y) now = i; });
    dots.forEach((a, i) => i === now ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  };
  addEventListener('scroll', mark, { passive: true });
  addEventListener('resize', mark);
  mark();
}

// Each project's version, date, download link and count come from its GitHub releases,
// so a new release shows here by itself. Without GitHub, the page keeps what is written in it.
for (const el of document.querySelectorAll('[data-repo]')) {
  fetch(`https://api.github.com/repos/rodingley/${el.dataset.repo}/releases?per_page=100`)
    .then(r => r.ok ? r.json() : Promise.reject(r.status))
    .then(all => {
      const list = all.filter(r => !r.draft && !r.prerelease);
      const last = list[0];
      if (!last) return;
      el.querySelector('[data-version]').textContent = last.tag_name.replace(/^v/, '');
      el.querySelector('[data-date]').textContent = new Date(last.published_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
      for (const a of el.querySelectorAll('[data-file]')) {
        const file = last.assets.find(f => new RegExp(a.dataset.file, 'i').test(f.name));
        if (file) a.href = file.browser_download_url;
      }
      const n = list.flatMap(r => r.assets).reduce((sum, f) => sum + f.download_count, 0);
      el.querySelector('[data-downloads]').textContent = n.toLocaleString('en-GB');
      el.querySelector('.live').hidden = !n;
    })
    .catch(() => {});
}
