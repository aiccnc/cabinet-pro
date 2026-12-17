// Home page: server health, plus the guides and videos from the help data.
// On the server the data is /api/help/videos; the static copy sets
// <meta name="help-data"> (data/help.json) and <meta name="help-page">.
(() => {
  const meta = (name, fallback) => document.querySelector(`meta[name="${name}"]`)?.content || fallback;
  const DATA_URL = meta('help-data', '/api/help/videos');
  const HELP_PAGE = meta('help-page', '/huong-dan');
  const HEALTH_URL = meta('health', '/api/health');

  document.querySelectorAll('[data-help-link]').forEach((a) => {
    const hash = a.dataset.helpLink;
    a.href = hash ? `${HELP_PAGE}#${hash}` : HELP_PAGE;
  });

  const status = document.getElementById('status');
  const show = (state, text) => {
    status.dataset.state = state;
    status.textContent = text;
  };
  if (HEALTH_URL === 'none') status.remove();
  else {
    fetch(HEALTH_URL, { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => (d && d.ok ? show('up', 'Máy chủ đang hoạt động') : show('down', 'Máy chủ báo lỗi')))
      .catch(() => show('down', 'Không kết nối được máy chủ'));
  }

  const el = (tag, attrs = {}, ...kids) => {
    const node = document.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => {
      if (v == null) return;
      if (k === 'class') node.className = v;
      else if (k === 'text') node.textContent = v;
      else node.setAttribute(k, v);
    });
    kids.forEach((kid) => kid && node.append(kid));
    return node;
  };
  const youtubeId = (url) => {
    const m = String(url || '').match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/);
    return m ? m[1] : null;
  };
  const byPosition = (a, b) => (a.position || 0) - (b.position || 0);

  const card = (href, image, cat, title, note, play) => el('a', { class: 'hcard', href },
    el('div', { class: `cover${play ? ' play' : ''}` }, image ? el('img', { src: image, alt: '', loading: 'lazy' }) : null),
    el('div', { class: 'meta' }, el('span', { class: 'cat', text: cat || '' }), el('h3', { text: title }), el('p', { text: note })));

  fetch(DATA_URL, { cache: 'no-cache' })
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
    .then((d) => {
      const guides = (d.guides || []).slice().sort(byPosition);
      if (guides.length) {
        document.getElementById('guide-grid').replaceChildren(...guides.map((g) =>
          card(`${HELP_PAGE}#${g.id}`, g.cover_url, g.category, g.title, `${g.step_count ?? g.steps?.length ?? 0} bước`)));
        document.getElementById('guides').hidden = false;
      }
      const videos = (d.videos || []).slice().sort(byPosition).slice(0, 4);
      if (videos.length) {
        document.getElementById('video-grid').replaceChildren(...videos.map((v) => {
          const id = youtubeId(v.url);
          return card(`${HELP_PAGE}#video`, id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : null, v.category, v.title, 'Video', true);
        }));
        document.getElementById('videos').hidden = false;
      }
    })
    .catch(() => {});
})();
